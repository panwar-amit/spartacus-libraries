import { TestBed } from '@angular/core/testing';
import { WindowRef } from '@spartacus/core';
import { LOGIN_WAYS, ScriptLoader } from '@amitpanwar/easy-logins-sap';
import { AppleButton } from './apple-button';
import { EasyAppleLoginModule } from './easy-apple-login.module';

describe('Login with Apple', () => {
  it('is known by the name that the extension uses', () => {
    TestBed.configureTestingModule({ imports: [EasyAppleLoginModule] });
    expect(TestBed.inject(LOGIN_WAYS)).toEqual([{ id: 'apple', button: AppleButton }]);
  });

  it('draws the button of Apple, and gives back the ID token and the name', async () => {
    const page = document.implementation.createHTMLDocument();
    const auth = { init: jasmine.createSpy(), renderButton: jasmine.createSpy() };
    const load = jasmine.createSpy().and.resolveTo();
    TestBed.configureTestingModule({
      providers: [
        { provide: WindowRef, useValue: { document: page, nativeWindow: { AppleID: { auth }, location: { origin: 'https://shop.example.com' } } } },
        { provide: ScriptLoader, useValue: { load } },
      ],
    });
    const button = TestBed.inject(AppleButton);
    const old = { clientId: 'c', nonce: 'old', language: 'de', done: jasmine.createSpy('old'), failed: jasmine.createSpy() };
    const now = { clientId: 'c', nonce: 'n', language: 'xx', done: jasmine.createSpy('now'), failed: jasmine.createSpy() };
    const place = page.createElement('div');
    await button.draw(place, old);
    await button.draw(place, now);
    expect(load.calls.allArgs().map(([a]) => a.split('/').at(-2))).toEqual(['de_DE', 'en_US']);
    expect(place.querySelectorAll('#appleid-signin').length).toBe(1);
    expect(auth.init.calls.mostRecent().args[0]).toEqual(
      jasmine.objectContaining({ clientId: 'c', nonce: 'n', usePopup: true, redirectURI: 'https://shop.example.com' }),
    );

    const tell = (name: string, detail: object) => page.dispatchEvent(new CustomEvent(name, { detail }));
    tell('AppleIDSignInOnFailure', { error: 'popup_closed_by_user' });
    expect(now.failed).not.toHaveBeenCalled();
    tell('AppleIDSignInOnFailure', { error: 'invalid_client' });
    expect(now.failed).toHaveBeenCalledTimes(1);
    tell('AppleIDSignInOnSuccess', { authorization: { id_token: 'id' }, user: { name: { firstName: 'Ann', lastName: 'Lee' } } });
    expect(now.done).toHaveBeenCalledOnceWith({ idToken: 'id', firstName: 'Ann', lastName: 'Lee' });
    expect(old.done).not.toHaveBeenCalled();
  });
});
