import { TestBed } from '@angular/core/testing';
import { WindowRef } from '@spartacus/core';
import { LOGIN_WAYS, ScriptLoader } from '@amitpanwar/easy-logins-sap';
import { EasyGoogleLoginModule } from './easy-google-login.module';
import { GoogleButton } from './google-button';

describe('Login with Google', () => {
  it('is known by the name that the extension uses', () => {
    TestBed.configureTestingModule({ imports: [EasyGoogleLoginModule] });
    expect(TestBed.inject(LOGIN_WAYS)).toEqual([{ id: 'google', button: GoogleButton }]);
  });

  it('draws the button of Google and gives back the ID token', async () => {
    let options: { client_id: string; nonce: string; callback(answer: object): void } | undefined;
    const drawn: { width: number }[] = [];
    const id = { initialize: (o: typeof options) => (options = o), renderButton: (_: HTMLElement, o: { width: number }) => drawn.push(o) };
    const done = jasmine.createSpy();
    TestBed.configureTestingModule({
      providers: [
        { provide: WindowRef, useValue: { nativeWindow: { google: { accounts: { id } } } } },
        { provide: ScriptLoader, useValue: { load: async () => undefined } },
      ],
    });
    await TestBed.inject(GoogleButton).draw(document.createElement('div'), { clientId: 'c', nonce: 'n', language: 'en', done, failed: () => undefined });
    expect([options?.client_id, options?.nonce]).toEqual(['c', 'n']);
    expect(drawn[0].width).toBe(200);
    options?.callback({ credential: 'id' });
    expect(done).toHaveBeenCalledOnceWith({ idToken: 'id' });
  });
});
