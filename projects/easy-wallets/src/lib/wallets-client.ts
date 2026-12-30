import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { OccEndpointsService } from '@spartacus/core';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CartAddress,
  WalletAddress,
  WalletCart,
  WalletDelivery,
  WalletOrderAnswer,
  WalletOrderRequest,
  WalletProblem,
  WalletSettings,
} from './wallets.model';

/** The OCC services of the extension easywallets, and the ones of SAP that "Buy with" on a product page needs. */
@Injectable({ providedIn: 'root' })
export class WalletsClient {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);

  settings(): Promise<WalletSettings> {
    return this.ask(this.http.get<WalletSettings>(this.endpoints.buildUrl('easyWallets')));
  }

  cart(at: CartAddress): Promise<WalletCart> {
    return this.ask(this.http.get<WalletCart>(this.url(at, 'cart')));
  }

  /** The customer chose the wallet on the payment page. No money moves. */
  select(at: CartAddress, wallet: string, paymentMethod: string): Promise<unknown> {
    return this.ask(this.http.post(this.url(at, 'select'), { wallet, paymentMethod }));
  }

  delivery(at: CartAddress, wallet: string, address: WalletAddress, deliveryMode?: string): Promise<WalletDelivery> {
    return this.ask(this.http.post<WalletDelivery>(this.url(at, 'delivery'), { wallet, address, deliveryMode }));
  }

  order(at: CartAddress, request: WalletOrderRequest): Promise<WalletOrderAnswer> {
    return this.ask(this.http.post<WalletOrderAnswer>(this.url(at, 'order'), request));
  }

  /** Which order a cart became. Refused with NO_ORDER if there is none. */
  placed(cartGuid: string): Promise<WalletOrderAnswer> {
    return this.ask(this.http.post<WalletOrderAnswer>(this.endpoints.buildUrl('easyWalletPlaced'), { cartGuid }));
  }

  /** A cart with one product only. The cart that the customer fills stays as it is. */
  async cartOf(userId: string, product: string, quantity: number): Promise<CartAddress> {
    const carts = this.endpoints.buildUrl('easyWalletCarts', { urlParams: { userId } });
    const cart = await this.ask(this.http.post<{ code: string; guid: string }>(carts, {}));
    const at = { userId, cartId: userId === 'anonymous' ? cart.guid : cart.code };
    const entries = this.endpoints.buildUrl('easyWalletEntries', { urlParams: { ...at } });
    const added = await this.ask(this.http.post<{ quantityAdded?: number }>(entries, { product: { code: product }, quantity }));
    if ((added.quantityAdded ?? 0) < quantity) {
      this.forget(at);
      throw new WalletProblem('OUT_OF_STOCK');
    }
    return at;
  }

  /** Removes a cart that "Buy with" made and nobody bought. It does not matter if this fails. */
  forget(at: CartAddress): void {
    this.http.delete(this.endpoints.buildUrl('easyWalletRemoveCart', { urlParams: { ...at } })).subscribe({ error: () => undefined });
  }

  private url(at: CartAddress, step: string): string {
    return this.endpoints.buildUrl('easyWalletCart', { urlParams: { ...at, step } });
  }

  private async ask<T>(answer: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(answer);
    } catch (e) {
      // Without a clear answer nobody knows if it worked, so this is never shown as a "no".
      const status = e instanceof HttpErrorResponse ? e.status : 0;
      throw new WalletProblem(status === 0 || status >= 500 ? 'UNKNOWN' : ((e as HttpErrorResponse).error?.code ?? 'REFUSED'));
    }
  }
}
