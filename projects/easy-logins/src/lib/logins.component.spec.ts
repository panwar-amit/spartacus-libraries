import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Injectable } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  AuthConfigService,
  AuthService,
  FeatureToggles,
  GlobalMessageService,
  I18nTestingModule,
  LanguageService,
  OccEndpointsService,
  SemanticPathService,
  WindowRef,
} from '@spartacus/core';
import { of, throwError } from 'rxjs';
import { LoginErrorHandler } from './login-error-handler';
import { LoginsComponent } from './logins.component';
import { LOGIN_WAYS, LoginButton, LoginDrawing } from './logins.model';
import { makeSecret } from './secret';
import { SignInService } from './sign-in.service';

@Injectable({ providedIn: 'root' })
class FakeButton extends LoginButton {
  drawings: LoginDrawing[] = [];
  broken = false;

  async draw(place: HTMLElement, drawing: LoginDrawing): Promise<void> {
    if (this.broken) {
      throw new Error('blocked');
    }
    place.textContent = 'button';
    this.drawings.push(drawing);
  }
}

const pause = () => new Promise((done) => setTimeout(done, 20));

describe('LoginsComponent', () => {
  let fixture: ComponentFixture<LoginsComponent>;
  let http: HttpTestingController;
  let button: FakeButton;
  let signedIn: string[][];

  async function open(offers: object[] | undefined, broken = false) {
    signedIn = [];
    TestBed.configureTestingModule({
      imports: [LoginsComponent, I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOGIN_WAYS, useValue: { id: 'google', button: FakeButton }, multi: true },
        { provide: LanguageService, useValue: { getActive: () => of('en') } },
        { provide: OccEndpointsService, useValue: { buildUrl: (name: string) => '/' + name } },
        { provide: SemanticPathService, useValue: { transform: () => ['/'] } },
        { provide: SignInService, useValue: { signIn: async (...a: string[]) => void signedIn.push(a) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    button = TestBed.inject(FakeButton);
    button.broken = broken;
    fixture = TestBed.createComponent(LoginsComponent);
    await settle();
    const asked = http.expectOne('/easyLogins');
    if (offers) {
      asked.flush({ logins: offers });
    } else {
      asked.flush({}, { status: 404, statusText: 'Not Found' });
    }
    await settle();
  }

  async function settle() {
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await pause();
    }
  }

  async function answer(body: object, status = 200) {
    const asked = http.expectOne('/easyLoginToken');
    asked.flush(body, { status, statusText: 'x' });
    await settle();
    return asked.request.body;
  }

  const google = { id: 'google', name: 'Google', clientId: 'c1' };
  const text = () => fixture.nativeElement.textContent as string;

  afterEach(() => http.verify());

  it('draws the button and signs in', async () => {
    await open([google]);
    expect(button.drawings.length).toBe(1);
    expect(button.drawings[0].clientId).toBe('c1');
    button.drawings[0].done({ idToken: 'id' });
    const sent = await answer({ status: 'OK', tokenId: 't', tokenCode: 'c' });
    expect(sent.idToken).toBe('id');
    expect(sent.secret).not.toBe(button.drawings[0].nonce);
    expect(signedIn).toEqual([['t', 'c']]);
  });

  it('shows nothing without the extension, or for a login without a library', async () => {
    await open(undefined);
    expect(text().trim()).toBe('');
  });

  it('shows only logins whose library is there', async () => {
    await open([{ id: 'apple', name: 'Apple', clientId: 'c2' }]);
    expect(text().trim()).toBe('');
  });

  it('shows nothing if the script of the provider is blocked', async () => {
    await open([google], true);
    expect(text().trim()).toBe('');
  });

  it('asks for the password of an account that exists, and keeps asking while it is wrong', async () => {
    await open([google]);
    button.drawings[0].done({ idToken: 'id' });
    await answer({ status: 'CONNECT', email: 'ann@example.com' });
    expect(text()).toContain('easyLogins.connectNote');
    expect(signedIn).toEqual([]);

    fixture.componentInstance.password = 'wrong';
    fixture.componentInstance.connect();
    expect((await answer({ code: 'WRONG_PASSWORD' }, 403)).password).toBe('wrong');
    expect(text()).toContain('easyLogins.problem.WRONG_PASSWORD');
    expect(text()).toContain('easyLogins.connectNote');

    fixture.componentInstance.password = 'right';
    fixture.componentInstance.connect();
    const sent = await answer({ status: 'OK', tokenId: 't', tokenCode: 'c' });
    expect([sent.password, sent.idToken]).toEqual(['right', 'id']);
    expect(signedIn).toEqual([['t', 'c']]);
    expect(fixture.componentInstance.password).toBe('');
  });

  it('starts again if the login has become too old while the customer looks for the password', async () => {
    await open([google]);
    button.drawings[0].done({ idToken: 'id' });
    await answer({ status: 'CONNECT', email: 'ann@example.com' });
    fixture.componentInstance.password = 'right';
    fixture.componentInstance.connect();
    await answer({ code: 'REFUSED' }, 401);
    expect(text()).toContain('easyLogins.problem.REFUSED');
    expect(button.drawings.length).toBe(2);
    expect(button.drawings[1].nonce).not.toBe(button.drawings[0].nonce);
  });

  it('explains a problem, also one that it does not know', async () => {
    await open([google]);
    button.drawings[0].done({ idToken: 'id' });
    await answer({ code: 'EMAIL_NOT_VERIFIED' }, 422);
    expect(text()).toContain('easyLogins.problem.EMAIL_NOT_VERIFIED');
    button.drawings[0].done({ idToken: 'id' });
    await answer({ code: 'SOMETHING_NEW' }, 400);
    expect(text()).toContain('easyLogins.problem.REFUSED');
  });
});

describe('SignInService', () => {
  function service(codeFlow: boolean, csrf = of({ parameterName: '_csrf', token: 'x' })) {
    const sent: unknown[] = [];
    const storage = new Map<string, string>();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { refreshCsrfToken: () => csrf, otpLoginWithCredentials: async (...a: string[]) => void sent.push(a) } },
        { provide: AuthConfigService, useValue: { customLoginEnabled: () => true, getCustomLoginFormEndpoint: () => '/login' } },
        { provide: FeatureToggles, useValue: { authorizationCodeFlowByDefault: codeFlow } },
        { provide: WindowRef, useValue: { document, localStorage: { setItem: (k: string, v: string) => storage.set(k, v) } } },
      ],
    });
    const it = TestBed.inject(SignInService);
    spyOn(HTMLFormElement.prototype, 'submit').and.callFake(function (this: HTMLFormElement) {
      sent.push(Object.fromEntries(new FormData(this) as unknown as Iterable<[string, string]>));
      this.remove();
    });
    return { it, sent, storage };
  }

  it('sends the token like the login form', async () => {
    const { it, sent, storage } = service(true);
    await it.signIn('t', 'c');
    expect(sent).toEqual([{ username: 't', password: 'c', _csrf: 'x' }]);
    expect([...storage.values()]).toEqual(['true']);
  });

  it('uses the sign-in of older storefronts', async () => {
    const { it, sent } = service(false);
    await it.signIn('t', 'c');
    expect(sent).toEqual([['t', 'c']]);
  });

  it('says when the page was open for too long', async () => {
    const { it, sent } = service(true, throwError(() => new Error('403')));
    await expectAsync(it.signIn('t', 'c')).toBeRejectedWith(jasmine.objectContaining({ code: 'EXPIRED' }));
    expect(sent).toEqual([]);
  });
});

describe('the rest', () => {
  it('makes another secret each time, and tells only its hash', async () => {
    const [a, b] = [await makeSecret(), await makeSecret()];
    expect(a.secret).not.toBe(b.secret);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a.secret));
    expect(a.nonce).toBe(Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, '0')).join(''));
  });

  it('explains its own problems and leaves the others to Spartacus', () => {
    const handler = TestBed.configureTestingModule({ providers: [{ provide: GlobalMessageService, useValue: {} }] }).inject(LoginErrorHandler);
    expect(handler.hasMatch(new HttpErrorResponse({ url: 'https://shop/occ/v2/site/easy/logins/token?lang=en' }))).toBeTrue();
    expect(handler.hasMatch(new HttpErrorResponse({ url: 'https://shop/occ/v2/site/users/current' }))).toBeFalse();
  });
});
