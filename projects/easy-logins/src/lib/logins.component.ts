import { afterNextRender, Component, ElementRef, inject, Injector, OnDestroy, signal, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nModule, LanguageService, UrlModule } from '@spartacus/core';
import { firstValueFrom } from 'rxjs';
import { LoginsClient } from './logins-client';
import { LOGIN_WAYS, LoginAnswer, LoginOffer, LoginProblem, LoginWay } from './logins.model';
import { problemTexts } from './logins.translations';
import { makeSecret } from './secret';
import { SignInService } from './sign-in.service';

/** An account that exists already. The customer shows with its password that it is theirs. */
interface Connection {
  offer: LoginOffer;
  answer: LoginAnswer;
  secret: string;
  email: string;
}

/** The buttons below the login form. Without the extensions in SAP Commerce there is nothing. */
@Component({
  selector: 'easy-logins',
  imports: [FormsModule, I18nModule, RouterLink, UrlModule],
  templateUrl: './logins.component.html',
  styleUrl: './logins.css',
})
export class LoginsComponent implements OnDestroy {
  private readonly client = inject(LoginsClient);
  private readonly signIn = inject(SignInService);
  private readonly language = inject(LanguageService);
  private readonly ways = inject(LOGIN_WAYS);
  private readonly injector = inject(Injector);
  private readonly places = viewChildren<ElementRef<HTMLElement>>('place');
  private gone = false;

  readonly offers = signal<LoginOffer[]>([]);
  /** Buttons that could not be drawn, for example because a blocker stops the script. */
  readonly missing = signal<string[]>([]);
  readonly connection = signal<Connection | undefined>(undefined);
  readonly working = signal(false);
  readonly problem = signal<string | undefined>(undefined);
  password = '';

  constructor() {
    // Only in a browser, not on a server that renders the page
    afterNextRender(() => this.start());
  }

  ngOnDestroy(): void {
    this.gone = true;
  }

  async connect(): Promise<void> {
    const at = this.connection();
    if (at && this.password) {
      await this.finish(at.offer, at.answer, at.secret, this.password);
    }
  }

  back(): void {
    this.connection.set(undefined);
    this.problem.set(undefined);
    this.password = '';
    afterNextRender(() => this.draw(), { injector: this.injector });
  }

  private async start(): Promise<void> {
    try {
      const offers = await this.client.offers();
      this.offers.set(offers.filter((o) => this.way(o)));
    } catch {
      return; // The shop has no such logins. The login form is still there
    }
    afterNextRender(() => this.draw(), { injector: this.injector });
  }

  private way(offer: LoginOffer): LoginWay | undefined {
    return this.ways.find((w) => w.id === offer.id);
  }

  private async draw(): Promise<void> {
    const language = await firstValueFrom(this.language.getActive());
    await Promise.all(
      this.offers().map(async (offer, i) => {
        const place = this.places()[i]?.nativeElement;
        const way = this.way(offer);
        if (!place || !way || this.gone) {
          return;
        }
        try {
          const { secret, nonce } = await makeSecret();
          await this.injector.get(way.button).draw(place, {
            clientId: offer.clientId,
            nonce,
            language,
            done: (answer) => this.finish(offer, answer, secret),
            failed: () => this.problem.set('REFUSED'),
          });
        } catch {
          this.missing.update((ids) => [...ids, offer.id]);
        }
      }),
    );
  }

  private async finish(offer: LoginOffer, answer: LoginAnswer, secret: string, password?: string): Promise<void> {
    if (this.working() || this.gone) {
      return;
    }
    this.working.set(true);
    this.problem.set(undefined);
    try {
      const result = await this.client.token(offer.id, answer, secret, password);
      if (result.status === 'CONNECT') {
        this.connection.set({ offer, answer, secret, email: result.email });
      } else {
        await this.signIn.signIn(result.tokenId, result.tokenCode);
      }
    } catch (e) {
      const code = e instanceof LoginProblem && e.code in problemTexts ? e.code : 'REFUSED';
      if (code !== 'WRONG_PASSWORD' && this.connection()) {
        this.back(); // The login at the provider is too old by now, so it must be done again
      }
      this.problem.set(code);
    } finally {
      this.password = '';
      this.working.set(false);
    }
  }
}
