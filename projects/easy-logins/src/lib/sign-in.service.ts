import { inject, Injectable } from '@angular/core';
import { AuthConfigService, AuthService, FeatureToggles, OAUTH_REDIRECT_FLOW_KEY, WindowRef } from '@spartacus/core';
import { firstValueFrom } from 'rxjs';
import { LoginProblem } from './logins.model';

/** Sends a one-time token to the sign-in of SAP Commerce, in the same way as the login form sends a user name and a password. */
@Injectable({ providedIn: 'root' })
export class SignInService {
  private readonly auth = inject(AuthService);
  private readonly config = inject(AuthConfigService);
  private readonly toggles = inject(FeatureToggles);
  private readonly window = inject(WindowRef);

  /** With the login page of Spartacus the browser leaves the page here and comes back signed in. */
  async signIn(tokenId: string, tokenCode: string): Promise<void> {
    if (!this.toggles.authorizationCodeFlowByDefault || !this.config.customLoginEnabled()) {
      await this.auth.otpLoginWithCredentials(tokenId, tokenCode);
      return;
    }
    const csrf = await firstValueFrom(this.auth.refreshCsrfToken()).catch(() => {
      // The page was open for too long, so the sign-in server has forgotten that somebody wants to log in
      throw new LoginProblem('EXPIRED');
    });
    // Spartacus looks for this when the browser comes back
    this.window.localStorage?.setItem(OAUTH_REDIRECT_FLOW_KEY, 'true');
    this.submit(this.config.getCustomLoginFormEndpoint(), { username: tokenId, password: tokenCode, [csrf.parameterName]: csrf.token });
  }

  protected submit(address: string, fields: Record<string, string>): void {
    const form = this.window.document.createElement('form');
    form.method = 'POST';
    form.action = address;
    form.hidden = true;
    for (const [name, value] of Object.entries(fields)) {
      form.append(Object.assign(this.window.document.createElement('input'), { type: 'hidden', name, value }));
    }
    this.window.document.body.append(form);
    form.submit();
  }
}
