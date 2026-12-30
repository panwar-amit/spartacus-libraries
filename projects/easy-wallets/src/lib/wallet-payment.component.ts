import { afterNextRender, ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { CheckoutConfig, CheckoutQueryResetEvent, CheckoutStepType } from '@spartacus/checkout/base/root';
import { EventService, RoutingService, TranslatePipe } from '@spartacus/core';
import { ClickEvent, ConfirmEvent } from './stripe';
import { WalletButtonsComponent } from './wallet-buttons.component';
import { WalletMessages } from './wallet-messages';
import { WalletsClient } from './wallets-client';
import { WalletCart } from './wallets.model';
import { OfferedWallet, WalletsService } from './wallets.service';

/** Wallets on the payment page, above the card. Here the customer only chooses the card: the money is held when they place the order. */
@Component({
  selector: 'easy-wallet-payment',
  imports: [TranslatePipe, WalletButtonsComponent],
  template: `
    @if (cart(); as cart) {
      <section class="wallets" [class.unusable]="!usable()" [class.working]="busy()" [attr.aria-busy]="busy()">
        <h3>{{ 'easyWallets.payWith' | cxTranslate }}</h3>
        @if (chosen(); as name) {
          <p role="status">
            {{ 'easyWallets.chosen' | cxTranslate: { name } }}
            <button type="button" class="btn btn-link" (click)="next()">{{ 'easyWallets.goOn' | cxTranslate }}</button>
          </p>
        }
        <easy-wallet-buttons
          [wallets]="wallets()"
          [amount]="cart.amount"
          [currency]="cart.currency"
          (usable)="usable.set($event)"
          (clicked)="open($event)"
          (confirmed)="choose($event)"
        />
        <p>{{ 'easyWallets.payNote' | cxTranslate }}</p>
        <p class="or">{{ 'easyWallets.orCard' | cxTranslate }}</p>
      </section>
    }
  `,
  styleUrl: './wallets.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletPaymentComponent {
  private readonly service = inject(WalletsService);
  private readonly client = inject(WalletsClient);
  private readonly messages = inject(WalletMessages);
  private readonly events = inject(EventService);
  private readonly routing = inject(RoutingService);
  private readonly config = inject(CheckoutConfig);
  private readonly buttons = viewChild(WalletButtonsComponent);

  readonly wallets = signal<OfferedWallet[]>([]);
  readonly cart = signal<WalletCart | undefined>(undefined);
  readonly usable = signal(false);
  readonly chosen = signal('');
  readonly busy = signal(false);

  constructor() {
    afterNextRender(() => void this.start());
  }

  open(e: ClickEvent): void {
    e.resolve();
  }

  async choose(e: ConfirmEvent): Promise<void> {
    this.busy.set(true);
    try {
      const method = await (this.buttons() as WalletButtonsComponent).paymentMethod();
      await this.client.select(await this.service.activeCart(), e.expressPaymentType, method);
      this.events.dispatch({}, CheckoutQueryResetEvent); // the next page must not show the payment from before
      this.next();
    } catch (problem) {
      e.paymentFailed({ reason: 'fail' });
      this.messages.show(problem);
    } finally {
      this.busy.set(false);
    }
  }

  /** The page after the payment, in the order that the shop has configured. */
  next(): void {
    const steps = this.config.checkout?.steps?.filter((s) => !s.disabled) ?? [];
    const here = steps.findIndex((s) => s.type.includes(CheckoutStepType.PAYMENT_DETAILS));
    this.routing.go({ cxRoute: (here >= 0 && steps[here + 1]?.routeName) || 'checkoutReviewOrder' });
  }

  private async start(): Promise<void> {
    try {
      const wallets = await this.service.offered();
      if (!wallets.length) {
        return;
      }
      const cart = await this.client.cart(await this.service.activeCart());
      this.wallets.set(wallets);
      this.chosen.set(wallets.find((w) => w.id === cart.wallet)?.name ?? '');
      if (cart.amount > 0) {
        this.cart.set(cart);
      }
    } catch {
      // Without wallets the page works as before.
    }
  }
}
