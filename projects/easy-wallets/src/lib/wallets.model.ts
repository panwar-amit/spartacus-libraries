import { InjectionToken } from '@angular/core';
import { Order } from '@spartacus/order/root';

/** A wallet that a library adds. The extension in SAP Commerce decides if the shop really offers it. */
export interface Wallet {
  /** As the extension calls it, and Stripe in its events. */
  id: string;
  /** The name of Stripe's button. */
  button: 'googlePay' | 'applePay';
}

/** All wallets of the storefront. Each library provides one. */
export const WALLETS = new InjectionToken<Wallet[]>('Wallets');

/** What the shop offers, as the extension easywallets says it. */
export interface WalletSettings {
  wallets: { id: string; name: string; express: boolean }[];
  publishableKey?: string;
  country?: string;
}

/** The total of a cart in minor units, for example cents. */
export interface WalletCart {
  guid: string;
  amount: number;
  currency: string;
  digits: number;
  /** The wallet that pays, if the customer has chosen one. */
  wallet?: string | null;
}

export interface WalletAddress {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
}

export interface WalletDelivery {
  amount: number;
  currency: string;
  selected: string;
  options: { id: string; name: string; description: string; amount: number }[];
}

/** What "Buy with" sends in place of the pages of the checkout. */
export interface ExpressDetails {
  contact: { email?: string; name?: string; phone?: string };
  address: WalletAddress;
  deliveryMode?: string;
}

export interface WalletOrderRequest {
  wallet: string;
  /** What the customer saw. The shop refuses if the total is another one now. */
  amount: number;
  paymentMethod?: string;
  express?: ExpressDetails;
}

/** The order, or what the customer's bank needs first. */
export interface WalletOrderAnswer {
  orderCode?: string;
  orderGuid?: string;
  order?: Order;
  action?: 'BANK';
  clientSecret?: string;
}

/** Whose cart it is, as OCC names it. */
export interface CartAddress {
  userId: string;
  cartId: string;
}

/** Something that the customer must know. The code is the key of a text. */
export class WalletProblem extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = 'WalletProblem';
  }
}
