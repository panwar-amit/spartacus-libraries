import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { ClickEvent, ConfirmEvent, DeliveryEvent, ReadyEvent, Stripe, StripeButtons, StripeElements } from './stripe';
import { WalletProblem } from './wallets.model';
import { OfferedWallet, WalletsService } from './wallets.service';

const WALLET_BUTTONS = ['googlePay', 'applePay'] as const;
const OTHERS = { link: 'never', paypal: 'never', amazonPay: 'never', klarna: 'never' };

/** The buttons of the wallets, drawn by Stripe. Google and Apple allow no other look. Empty if the customer's device has no wallet. */
@Component({
  selector: 'easy-wallet-buttons',
  template: '<div #place></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletButtonsComponent {
  private readonly service = inject(WalletsService);
  private readonly place = viewChild.required<ElementRef<HTMLElement>>('place');

  readonly wallets = input.required<OfferedWallet[]>();
  readonly amount = input.required<number>();
  readonly currency = input.required<string>();
  /** "Buy with": the wallet also asks for address, delivery and contact. */
  readonly express = input(false);

  /** If the customer has any of the wallets. */
  readonly usable = output<boolean>();
  readonly clicked = output<ClickEvent>();
  readonly addressed = output<DeliveryEvent>();
  readonly deliveryChosen = output<DeliveryEvent>();
  readonly confirmed = output<ConfirmEvent>();
  readonly closed = output<void>();

  private readonly elements = signal<StripeElements | undefined>(undefined);
  private stripe?: Stripe;
  private buttons?: StripeButtons;
  private gone = false;

  constructor() {
    effect(() => {
      this.wallets();
      this.currency();
      const place = this.place().nativeElement;
      untracked(() => void this.draw(place));
    });
    effect(() => {
      const amount = this.amount();
      this.elements()?.update({ amount });
    });
    inject(DestroyRef).onDestroy(() => {
      this.gone = true;
      this.buttons?.destroy();
    });
  }

  /** The total in the open wallet, for example with another delivery. */
  total(amount: number): void {
    this.elements()?.update({ amount });
  }

  /** The card that the customer approved, for the shop to use. No money moves here. */
  async paymentMethod(): Promise<string> {
    const elements = this.elements() as StripeElements;
    const checked = await elements.submit();
    const made = checked.error ? undefined : await (this.stripe as Stripe).createPaymentMethod({ elements });
    if (!made?.paymentMethod) {
      throw new WalletProblem('DECLINED');
    }
    return made.paymentMethod.id;
  }

  private async draw(place: HTMLElement): Promise<void> {
    this.buttons?.destroy();
    this.buttons = undefined;
    try {
      this.stripe = await this.service.stripe();
      if (!this.gone) {
        this.mount(place, this.stripe);
      }
    } catch {
      this.usable.emit(false); // the other ways to pay still work
    }
  }

  private mount(place: HTMLElement, stripe: Stripe): void {
    const elements = stripe.elements({
      mode: 'payment',
      amount: this.amount(),
      currency: this.currency().toLowerCase(),
      captureMethod: 'manual',
      paymentMethodCreation: 'manual',
      allowedPaymentMethodTypes: ['card'],
    });
    const offered = this.wallets().map((w) => w.button);
    const look = this.express() ? 'buy' : 'plain';
    const buttons = elements.create('expressCheckout', {
      paymentMethods: { ...OTHERS, ...Object.fromEntries(WALLET_BUTTONS.map((b) => [b, offered.includes(b) ? 'always' : 'never'])) },
      buttonType: { googlePay: look, applePay: look },
      buttonHeight: 48,
      ...(this.express()
        ? {
            emailRequired: true,
            phoneNumberRequired: true,
            shippingAddressRequired: true,
            // Stripe wants one before it knows the address. The real ones replace it as soon as the wallet tells the address.
            shippingRates: [{ id: 'later', displayName: '…', amount: 0 }],
          }
        : {}),
    });
    buttons.on('ready', (e: ReadyEvent) => this.usable.emit(Object.values(e.availablePaymentMethods ?? {}).some(Boolean)));
    buttons.on('loaderror', () => this.usable.emit(false));
    buttons.on('click', (e: ClickEvent) => this.clicked.emit(e));
    buttons.on('shippingaddresschange', (e: DeliveryEvent) => this.addressed.emit(e));
    buttons.on('shippingratechange', (e: DeliveryEvent) => this.deliveryChosen.emit(e));
    buttons.on('confirm', (e: ConfirmEvent) => this.confirmed.emit(e));
    buttons.on('cancel', () => this.closed.emit());
    buttons.mount(place);
    this.buttons = buttons;
    this.elements.set(elements);
  }
}
