import { afterNextRender, Directive, inject, signal, viewChild } from '@angular/core';
import { ClickEvent, ConfirmEvent, DeliveryEvent } from './stripe';
import { WalletButtonsComponent } from './wallet-buttons.component';
import { WalletMessages } from './wallet-messages';
import { WalletsClient } from './wallets-client';
import { CartAddress, WalletAddress, WalletDelivery, WalletProblem } from './wallets.model';
import { OfferedWallet, WalletsService } from './wallets.service';

/** What "Buy with" does on every page. The page says which cart it is about. */
@Directive()
export abstract class WalletExpress {
  protected readonly service = inject(WalletsService);
  protected readonly client = inject(WalletsClient);
  private readonly messages = inject(WalletMessages);
  private readonly buttons = viewChild(WalletButtonsComponent);

  readonly wallets = signal<OfferedWallet[]>([]);
  readonly usable = signal(false);
  readonly busy = signal(false);
  private cart?: Promise<CartAddress>;
  private wallet = '';
  private address?: WalletAddress;
  private delivery?: WalletDelivery;

  constructor() {
    afterNextRender(() => void this.start());
  }

  /** The cart to buy, made now if needed. */
  protected abstract cartToBuy(): Promise<CartAddress>;

  /** The total to begin with, before the wallet tells the address. */
  protected abstract firstAmount(): number;

  /** The customer went away without buying. */
  protected abandoned(_cart: CartAddress): void {
    // the cart stays
  }

  open(e: ClickEvent): void {
    this.wallet = e.expressPaymentType;
    this.address = this.delivery = undefined;
    this.cart = this.cartToBuy();
    this.cart.catch(() => undefined); // told when the wallet asks for the delivery
    this.buttons()?.total(this.firstAmount());
    e.resolve(); // within a second, or the wallet does not open
  }

  async deliverTo(e: DeliveryEvent): Promise<void> {
    this.address = e.address;
    await this.ask(e);
  }

  async deliverBy(e: DeliveryEvent): Promise<void> {
    await this.ask(e, e.shippingRate?.id);
  }

  async buy(e: ConfirmEvent): Promise<void> {
    this.busy.set(true);
    try {
      if (!this.delivery || !this.cart) {
        throw new WalletProblem('ADDRESS_INCOMPLETE');
      }
      const at = await this.cart;
      const { guid } = await this.client.cart(at);
      const paymentMethod = await (this.buttons() as WalletButtonsComponent).paymentMethod();
      const answer = await this.service.place(at, guid, {
        wallet: this.wallet,
        amount: this.delivery.amount,
        paymentMethod,
        express: {
          contact: { ...e.billingDetails, name: e.shippingAddress?.name ?? e.billingDetails?.name },
          address: e.shippingAddress?.address ?? {},
          deliveryMode: this.delivery.selected,
        },
      });
      this.cart = undefined;
      await this.service.thank(at, answer);
    } catch (problem) {
      e.paymentFailed({ reason: 'fail' });
      this.messages.show(problem);
    } finally {
      this.busy.set(false);
    }
  }

  async close(): Promise<void> {
    const cart = await this.cart?.catch(() => undefined);
    this.cart = undefined;
    if (cart) {
      this.abandoned(cart);
    }
  }

  /** The delivery modes and the total for the address, shown in the open wallet. */
  private async ask(e: DeliveryEvent, mode?: string): Promise<void> {
    try {
      const cart = await (this.cart as Promise<CartAddress>);
      const delivery = await this.client.delivery(cart, this.wallet, this.address ?? {}, mode);
      this.delivery = delivery;
      this.buttons()?.total(delivery.amount);
      // The wallet marks the first one, so the chosen one goes there.
      const rates = [...delivery.options].sort((a, b) => Number(b.id === delivery.selected) - Number(a.id === delivery.selected));
      e.resolve({ shippingRates: rates.map((o) => ({ id: o.id, displayName: o.name, amount: o.amount })) });
    } catch (problem) {
      this.delivery = undefined;
      e.reject();
      this.messages.show(problem);
    }
  }

  private async start(): Promise<void> {
    this.wallets.set((await this.service.offered()).filter((w) => w.express));
  }
}
