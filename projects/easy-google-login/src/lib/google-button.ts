import { inject, Injectable } from '@angular/core';
import { WindowRef } from '@spartacus/core';
import { LoginButton, LoginDrawing, ScriptLoader } from '@amitpanwar/easy-logins-sap';

/** The part of Google's script that is used here. */
interface Google {
  accounts: {
    id: {
      initialize(options: { client_id: string; nonce: string; callback: (answer: { credential: string }) => void }): void;
      renderButton(place: HTMLElement, options: object): void;
    };
  };
}

/** Google wants its script to come from its own address, always. */
const SCRIPT = 'https://accounts.google.com/gsi/client';
/** Google draws no button below 200 pixels, and Apple none above 375. Both buttons shall have the same width. */
const WIDTH = { min: 200, max: 375 };

@Injectable({ providedIn: 'root' })
export class GoogleButton extends LoginButton {
  private readonly scripts = inject(ScriptLoader);
  private readonly window = inject(WindowRef);

  async draw(place: HTMLElement, drawing: LoginDrawing): Promise<void> {
    await this.scripts.load(SCRIPT);
    const { id } = (this.window.nativeWindow as unknown as { google: Google }).google.accounts;
    id.initialize({ client_id: drawing.clientId, nonce: drawing.nonce, callback: (answer) => drawing.done({ idToken: answer.credential }) });
    place.replaceChildren();
    const width = Math.min(WIDTH.max, Math.max(WIDTH.min, Math.floor(place.clientWidth)));
    id.renderButton(place, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', width, locale: drawing.language });
  }
}
