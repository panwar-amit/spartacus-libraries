import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject, Injectable, Injector } from '@angular/core';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { OccEndpointsService } from '@spartacus/core';
import { catchError, firstValueFrom, from, Observable, switchMap } from 'rxjs';
import { WalletMessages } from './wallet-messages';
import { WalletsClient } from './wallets-client';
import { WalletCart, WalletProblem } from './wallets.model';
import { WalletsService } from './wallets.service';

/**
 * Spartacus' button "Place Order" stays as it is. If a wallet pays for the cart, the order goes to the extension easywallets, which holds the
 * money first. SAP's own service would place it without money, so the extension makes it refuse such carts.
 */
@Injectable()
export class PlaceOrderInterceptor implements HttpInterceptor {
  // Everything is looked up late: these services use HTTP too, and Angular would find a circle.
  private readonly injector = inject(Injector);

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const address = new URL(request.urlWithParams, 'https://shop.invalid');
    const found = request.method === 'POST' ? /\/users\/([^/]+)\/orders$/.exec(address.pathname) : null;
    const cartId = address.searchParams.get('cartId');
    if (!found || !cartId || !request.url.startsWith(this.injector.get(OccEndpointsService).getBaseUrl())) {
      return next.handle(request);
    }
    const at = { userId: decodeURIComponent(found[1]), cartId };
    return from(this.injector.get(WalletsClient).cart(at)).pipe(
      catchError(() => from([undefined])), // the extension is not there
      switchMap((cart) => (cart?.wallet ? from(this.place(request, at, cart)) : next.handle(request))),
    );
  }

  private async place(request: HttpRequest<unknown>, at: { userId: string; cartId: string }, cart: WalletCart) {
    try {
      const amount = await this.shown(cart);
      const answer = await this.injector.get(WalletsService).place(at, cart.guid, { wallet: cart.wallet as string, amount });
      return new HttpResponse({ status: 201, url: request.url, body: answer.order ?? { code: answer.orderCode } });
    } catch (e) {
      const problem = e instanceof WalletProblem ? e : new WalletProblem('UNKNOWN');
      this.injector.get(WalletMessages).show(problem);
      throw new HttpErrorResponse({ status: 409, url: request.url, error: { errors: [{ type: 'WalletProblem', message: problem.code }] } });
    }
  }

  /** The total on the customer's page, not the one the shop has just now. */
  private async shown(cart: WalletCart): Promise<number> {
    const seen = await firstValueFrom(this.injector.get(ActiveCartFacade).getActive());
    const value = (seen.totalPriceWithTax ?? seen.totalPrice)?.value;
    return value === undefined ? cart.amount : Math.round(value * 10 ** cart.digits);
  }
}
