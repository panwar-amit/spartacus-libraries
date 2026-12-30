import { inject, Injectable } from '@angular/core';
import { WindowRef } from '@spartacus/core';
import { WalletAddress } from './wallets.model';

/** The part of Stripe's script that is used here. */
export interface Stripe {
  elements(options: object): StripeElements;
  createPaymentMethod(options: { elements: StripeElements }): Promise<{ paymentMethod?: { id: string }; error?: object }>;
  handleNextAction(options: { clientSecret: string }): Promise<{ error?: object }>;
}
export interface StripeElements {
  create(type: 'expressCheckout', options: object): StripeButtons;
  update(options: { amount: number }): void;
  submit(): Promise<{ error?: object }>;
}
export interface StripeButtons {
  mount(place: HTMLElement): void;
  destroy(): void;
  on(event: string, listener: (e: never) => void): void;
}
export interface ReadyEvent {
  availablePaymentMethods?: Record<string, boolean>;
}
export interface ClickEvent {
  expressPaymentType: string;
  resolve(options?: object): void;
  reject(): void;
}
export interface ShippingRate {
  id: string;
  displayName: string;
  amount: number;
}
export interface DeliveryEvent {
  address: WalletAddress;
  shippingRate?: ShippingRate;
  resolve(options?: { shippingRates?: ShippingRate[] }): void;
  reject(): void;
}
export interface ConfirmEvent {
  expressPaymentType: string;
  billingDetails?: { name?: string; email?: string; phone?: string };
  shippingAddress?: { name?: string; address: WalletAddress };
  shippingRate?: ShippingRate;
  paymentFailed(options: { reason: string }): void;
}

/** Stripe wants its script to come from its own address, always. The version is the one that the extension uses. */
const SCRIPT = 'https://js.stripe.com/endive/stripe.js';

/** Loads Stripe's script only when a page shows a wallet. */
@Injectable({ providedIn: 'root' })
export class StripeLoader {
  private readonly window = inject(WindowRef);
  private script?: Promise<(key: string, options: object) => Stripe>;
  private readonly made = new Map<string, Stripe>();

  async load(key: string, locale: string): Promise<Stripe> {
    const create = await (this.script ??= this.fetch());
    const id = `${key} ${locale}`;
    if (!this.made.has(id)) {
      this.made.set(id, create(key, { locale }));
    }
    return this.made.get(id) as Stripe;
  }

  private fetch(): Promise<(key: string, options: object) => Stripe> {
    return new Promise((done, failed) => {
      const script = this.window.document.createElement('script');
      script.src = SCRIPT;
      script.onload = () => done((this.window.nativeWindow as unknown as { Stripe: (key: string, options: object) => Stripe }).Stripe);
      script.onerror = () => {
        this.script = undefined; // so that the next page tries again
        failed(new Error('The script of Stripe did not load'));
      };
      this.window.document.head.appendChild(script);
    });
  }
}
