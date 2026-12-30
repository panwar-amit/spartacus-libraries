import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Cart } from '@spartacus/cart/base/root';
import { OCC_USER_ID_ANONYMOUS, OccEndpointsService, UserIdService } from '@spartacus/core';
import { Order } from '@spartacus/order/root';
import { Observable, firstValueFrom } from 'rxjs';

/** What the shop offers */
export interface PayMethods {
  methods: string[];
  /** The shop also has its form for cards */
  cards: boolean;
}

/** A payment that has started. Both numbers are secret: who has them can ask for the order. */
export interface Started {
  payment: string;
  cart: string;
  show: 'paytm' | 'link' | 'qr';
  /** Paytm's own window */
  script?: string;
  token?: string;
  amount?: string;
  /** Opens the app on this phone */
  link?: string;
  /** A PNG in Base64, for the app on another phone */
  image?: string;
}

export interface PayResult {
  state: 'WAITING' | 'FAILED' | 'ORDERED' | 'PAYING_BACK';
  order?: Order;
}

/** Why a payment did not start: a code of the easy extension groczypay */
export class PayProblem extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** The services of the easy extension groczypay. The browser never decides if something is paid: it only asks. */
@Injectable({ providedIn: 'root' })
export class PayService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);
  private readonly users = inject(UserIdService);

  methods(): Observable<PayMethods> {
    return this.http.get<PayMethods>(this.endpoints.buildUrl('groczyPay'));
  }

  async start(cart: Cart, method: string, device: string): Promise<Started> {
    const userId = await firstValueFrom(this.users.takeUserId());
    // Anonymous customers know their cart by the long GUID only
    const id = userId === OCC_USER_ID_ANONYMOUS ? cart.guid : cart.code;
    const amount = (cart.totalPriceWithTax ?? cart.totalPrice)?.value;
    try {
      return await firstValueFrom(this.http.post<Started>(this.endpoints.buildUrl('groczyPayStart', { urlParams: { userId, id } }), { method, device, amount, terms: true }));
    } catch (e) {
      throw new PayProblem((e instanceof HttpErrorResponse && e.error?.code) || 'NOT_AVAILABLE');
    }
  }

  result({ payment, cart }: Pick<Started, 'payment' | 'cart'>): Promise<PayResult> {
    return firstValueFrom(this.http.post<PayResult>(this.endpoints.buildUrl('groczyPayResult'), { payment, cart }));
  }
}
