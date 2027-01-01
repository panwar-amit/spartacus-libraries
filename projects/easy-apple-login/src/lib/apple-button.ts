import { inject, Injectable } from '@angular/core';
import { WindowRef } from '@spartacus/core';
import { LoginButton, LoginDrawing, ScriptLoader } from '@amitpanwar/easy-logins-sap';

/** The part of Apple's script that is used here. */
interface Apple {
  auth: {
    init(options: object): void;
    renderButton(): void;
  };
}
interface AppleAnswer {
  authorization?: { id_token?: string };
  user?: { name?: { firstName?: string; lastName?: string } };
}

/** The languages of Apple's button that Spartacus has too. Others get English. */
const LANGUAGES: Record<string, string> = {
  cs: 'cs_CZ', de: 'de_DE', en: 'en_US', es: 'es_ES', fr: 'fr_FR', hi: 'hi_IN', hu: 'hu_HU', id: 'id_ID', it: 'it_IT', ja: 'ja_JP', ko: 'ko_KR',
  pl: 'pl_PL', pt: 'pt_BR', ru: 'ru_RU', zh: 'zh_CN', zh_TW: 'zh_TW',
};
/** The customer closed the window. That is no problem to talk about. */
const CLOSED = ['popup_closed_by_user', 'user_cancelled_authorize', 'user_trigger_new_signin_flow'];

@Injectable({ providedIn: 'root' })
export class AppleButton extends LoginButton {
  private readonly scripts = inject(ScriptLoader);
  private readonly window = inject(WindowRef);
  private drawing?: LoginDrawing;

  async draw(place: HTMLElement, drawing: LoginDrawing): Promise<void> {
    const language = LANGUAGES[drawing.language] ?? 'en_US';
    // Apple wants its script to come from its own address, always
    await this.scripts.load(`https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/${language}/appleid.auth.js`);
    this.listen();
    this.drawing = drawing;
    // Apple's script looks for this id, and draws into it
    const button = Object.assign(this.window.document.createElement('div'), { id: 'appleid-signin' });
    Object.assign(button.dataset, { color: 'black', border: 'false', type: 'continue', width: '100%', height: '40' });
    button.style.cssText = 'cursor:pointer;height:40px;max-width:375px;width:100%';
    place.replaceChildren(button);
    const { auth } = (this.window.nativeWindow as unknown as { AppleID: Apple }).AppleID;
    auth.init({
      clientId: drawing.clientId,
      scope: 'name email',
      // Must be registered at Apple, although the answer comes from the window and nobody goes there
      redirectURI: this.window.nativeWindow?.location.origin,
      nonce: drawing.nonce,
      usePopup: true,
    });
    auth.renderButton();
  }

  /** Apple tells the whole page about the answer, so this listens once and gives it to the last drawing. */
  private listen(): void {
    if (this.drawing) {
      return;
    }
    this.window.document.addEventListener('AppleIDSignInOnSuccess', (e) => {
      const { authorization, user } = (e as CustomEvent<AppleAnswer>).detail;
      if (authorization?.id_token) {
        this.drawing?.done({ idToken: authorization.id_token, firstName: user?.name?.firstName, lastName: user?.name?.lastName });
      } else {
        this.drawing?.failed();
      }
    });
    this.window.document.addEventListener('AppleIDSignInOnFailure', (e) => {
      if (!CLOSED.includes((e as CustomEvent<{ error?: string }>).detail?.error ?? '')) {
        this.drawing?.failed();
      }
    });
  }
}
