import { HTTP_INTERCEPTORS, HttpClient, HttpErrorResponse, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { OccEndpointsService } from '@spartacus/core';
import { firstValueFrom, of } from 'rxjs';
import { PlaceOrderInterceptor } from './place-order.interceptor';
import { WalletMessages } from './wallet-messages';
import { WalletsClient } from './wallets-client';
import { WalletProblem } from './wallets.model';
import { WalletsService } from './wallets.service';

const URL_ = '/occ/v2/shop/users/anonymous/orders?fields=FULL&cartId=g-1&termsChecked=true';
const settle = () => new Promise((done) => setTimeout(done));

describe('PlaceOrderInterceptor', () => {
  let http: HttpTestingController;
  const cart = jasmine.createSpy('cart');
  const place = jasmine.createSpy('place');
  const show = jasmine.createSpy('show');

  beforeEach(() => {
    [cart, place, show].forEach((s) => s.calls.reset());
    cart.and.resolveTo({ guid: 'g-1', amount: 5000, currency: 'USD', digits: 2, wallet: 'google_pay' });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: PlaceOrderInterceptor, multi: true },
        { provide: OccEndpointsService, useValue: { getBaseUrl: () => '/occ/v2/shop' } },
        { provide: WalletsClient, useValue: { cart } },
        { provide: WalletsService, useValue: { place } },
        { provide: WalletMessages, useValue: { show } },
        { provide: ActiveCartFacade, useValue: { getActive: () => of({ totalPriceWithTax: { value: 19.99 } }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  const placeOrder = (url = URL_) => firstValueFrom(TestBed.inject(HttpClient).post(url, {}));

  it('sends the order to the wallet, with the total that the customer saw', async () => {
    place.and.resolveTo({ orderCode: '1', order: { code: '1' } });
    expect(await placeOrder()).toEqual({ code: '1' });
    expect(place).toHaveBeenCalledOnceWith({ userId: 'anonymous', cartId: 'g-1' }, 'g-1', { wallet: 'google_pay', amount: 1999 });
    http.verify();
  });

  it('leaves orders with another payment to SAP', async () => {
    cart.and.resolveTo({ guid: 'g-1', amount: 5000, currency: 'USD', digits: 2, wallet: null });
    const answer = placeOrder();
    await settle();
    http.expectOne(URL_).flush({ code: '2' });
    expect(await answer).toEqual({ code: '2' });
    expect(place).not.toHaveBeenCalled();
  });

  it('leaves all orders to SAP if the extension is not installed', async () => {
    cart.and.rejectWith(new WalletProblem('REFUSED'));
    const answer = placeOrder();
    await settle();
    http.expectOne(URL_).flush({ code: '3' });
    expect(await answer).toEqual({ code: '3' });
  });

  it('does not touch other requests, and no other server', async () => {
    for (const url of ['/occ/v2/shop/users/current/carts?cartId=1', 'https://other.example/users/current/orders?cartId=1']) {
      const answer = placeOrder(url);
      http.expectOne(url).flush({});
      await answer;
    }
    expect(cart).not.toHaveBeenCalled();
  });

  it('tells the customer once, and Spartacus that there is no order', async () => {
    place.and.rejectWith(new WalletProblem('DECLINED'));
    const error = await placeOrder().then(fail, (e: HttpErrorResponse) => e);
    expect(show).toHaveBeenCalledOnceWith(jasmine.objectContaining({ code: 'DECLINED' }));
    expect((error as HttpErrorResponse).error.errors[0].type).toBe('WalletProblem');
  });
});
