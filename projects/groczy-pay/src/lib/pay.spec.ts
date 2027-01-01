import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { ConverterService, EventService, GlobalMessageService, I18nTestingModule, OccEndpointsService, RoutingService, SemanticPathService, UserIdService, WindowRef } from '@spartacus/core';
import { OrderFacade } from '@spartacus/order/root';
import { of } from 'rxjs';
import { PayErrorHandler } from './pay-error.handler';
import { PayComponent } from './pay.component';
import { Started } from './pay.service';
import { payTranslations } from './pay.translations';
import { PayWatch } from './pay.watch';
import { PaytmWindow } from './paytm-window';

const tick = () => new Promise((done) => setTimeout(done, 5));
const LINK = 'intent://pay?pa=shop@example&tr=GZ1&am=137.00&cu=INR#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end';

describe('Paying online', () => {
  let http: HttpTestingController;
  let user: string;
  let agent: string;
  let stored: Record<string, string>;
  let page: ComponentFixture<PayComponent>;
  let closePaytm: () => void;
  const routing = { go: jasmine.createSpy('go') };
  const orders = { setPlacedOrder: jasmine.createSpy('placed'), getOrderDetails: () => of({ code: '1' }) };
  const events = { dispatch: jasmine.createSpy('dispatch') };
  const carts = { getActive: () => of({ code: '001', guid: 'long-guid', totalPriceWithTax: { value: 137, formattedValue: '₹137.00' } }), reloadActiveCart: jasmine.createSpy('reload') };
  const paytm = { open: (_: Started, closed: () => void) => { closePaytm = closed; return Promise.resolve(); } };

  beforeEach(() => {
    user = 'anonymous';
    agent = 'Mozilla/5.0 (Macintosh)';
    stored = {};
    [routing.go, orders.setPlacedOrder, events.dispatch, carts.reloadActiveCart].forEach((spy) => spy.calls.reset());
    const sessionStorage = { getItem: (k: string) => stored[k] ?? null, setItem: (k: string, v: string) => (stored[k] = v), removeItem: (k: string) => delete stored[k] };
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: WindowRef, useValue: { sessionStorage, get nativeWindow() { return { navigator: { userAgent: agent } }; } } },
        { provide: UserIdService, useValue: { takeUserId: () => of(user) } },
        { provide: OccEndpointsService, useValue: { buildUrl: (name: string, o?: { urlParams: Record<string, string> }) => `/${name}${o ? '/' + o.urlParams['userId'] + '/' + o.urlParams['id'] : ''}` } },
        { provide: ActiveCartFacade, useValue: carts },
        { provide: OrderFacade, useValue: orders },
        { provide: EventService, useValue: events },
        { provide: RoutingService, useValue: routing },
        { provide: ConverterService, useValue: { convert: (x: unknown) => x } },
        { provide: SemanticPathService, useValue: { transform: () => ['/terms'] } },
        { provide: GlobalMessageService, useValue: { add: () => undefined } },
        { provide: PaytmWindow, useValue: paytm },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(PayWatch).pause = 1;
  });

  afterEach(() => TestBed.inject(PayWatch).stop());

  const show = (methods = ['paytm', 'googlepay'], cards = true) => {
    page = TestBed.createComponent(PayComponent);
    http.expectOne('/groczyPay').flush({ methods, cards });
    page.detectChanges();
  };
  const element = () => page.nativeElement as HTMLElement;
  const press = async (n: number) => {
    element().querySelectorAll<HTMLButtonElement>('.ways button')[n].click();
    await tick();
    page.detectChanges();
  };
  const accept = () => element().querySelector<HTMLInputElement>('.terms input')?.click();
  const answer = async (body: object, status = 200) => {
    http.expectOne('/groczyPayResult').flush(body, { status, statusText: 'x' });
    await tick();
    page?.detectChanges();
  };
  const started = async (more: object) => {
    http.expectOne((r) => r.url.startsWith('/groczyPayStart')).flush({ payment: 'GZ1', cart: 'long-guid', ...more });
    await tick();
    page.detectChanges();
  };

  it('shows nothing if the shop has no way to pay online', () => {
    show([]);
    expect(element().textContent?.trim()).toBe('');
  });

  it('hides the form for cards only if the shop has none', () => {
    show();
    expect(element().classList).not.toContain('only');
    show(['paytm'], false);
    expect(element().classList).toContain('only');
  });

  it('does not start before the terms are accepted', async () => {
    show();
    await press(0);
    http.expectNone((r) => r.url.startsWith('/groczyPayStart'));
    expect(element().querySelector('.problem')?.textContent).toContain('groczyPay.terms');
  });

  it('starts with the total that the customer sees, and tells the kind of phone', async () => {
    agent = 'Mozilla/5.0 (Linux; Android 16)';
    show();
    accept();
    await press(0);
    const request = http.expectOne('/groczyPayStart/anonymous/long-guid').request;
    expect(request.body).toEqual({ method: 'googlepay', device: 'android', amount: 137, terms: true });
  });

  it('uses the short number of the cart for customers with an account', async () => {
    user = 'current';
    show();
    accept();
    await press(1);
    expect(http.expectOne('/groczyPayStart/current/001').request.body.method).toBe('paytm');
  });

  it('opens the app with a link, and shows the order when the shop has it', async () => {
    show();
    accept();
    await press(0);
    await started({ show: 'link', link: LINK });
    expect(element().querySelector('a.btn')?.getAttribute('href')).toBe(LINK);
    await answer({ state: 'WAITING' });
    http.expectOne('/groczyPayResult').error(new ProgressEvent('offline')); // no answer is not a no
    await tick();
    await answer({ state: 'ORDERED', order: { code: '1' } });
    expect(orders.setPlacedOrder).toHaveBeenCalledWith({ code: '1' });
    expect(routing.go).toHaveBeenCalledWith({ cxRoute: 'orderConfirmation' });
    expect(stored).toEqual({});
  });

  for (const link of ['javascript:alert(1)', 'https://example.com', 'intent://pay?a=1#Intent;scheme=upi;package=com.example.evil;end']) {
    it(`does not offer the link ${link}`, async () => {
      show();
      accept();
      await press(0);
      await started({ show: 'link', link });
      expect(element().querySelector('a.btn')).toBeNull();
    });
  }

  it('shows the QR code as a picture', async () => {
    show();
    accept();
    await press(0);
    await started({ show: 'qr', image: 'iVBORw0K' });
    expect(element().querySelector('img')?.src).toBe('data:image/png;base64,iVBORw0K');
  });

  it('lets the customer try again in the open window of Paytm', async () => {
    show();
    accept();
    await press(1);
    await started({ show: 'paytm' });
    await answer({ state: 'FAILED' });
    expect(TestBed.inject(PayWatch).state()).toBe('waiting');
    closePaytm();
    await answer({ state: 'FAILED' });
    expect(element().querySelector('.problem')?.textContent).toContain('groczyPay.failed');
  });

  it('tells that the money comes back', async () => {
    show();
    accept();
    await press(0);
    await started({ show: 'qr', image: 'iVBORw0K' });
    await answer({ state: 'PAYING_BACK' });
    expect(element().querySelector('.problem')?.textContent).toContain('groczyPay.payingBack');
  });

  it('loads the cart again if the total is another one', async () => {
    show();
    accept();
    await press(0);
    http.expectOne((r) => r.url.startsWith('/groczyPayStart')).flush({ code: 'TOTAL_CHANGED' }, { status: 409, statusText: 'x' });
    await tick();
    page.detectChanges();
    expect(element().querySelector('.problem')?.textContent).toContain('groczyPay.changed');
    expect(carts.reloadActiveCart).toHaveBeenCalled();
  });

  it('goes on asking after the page was loaded again', async () => {
    stored['groczy-pay'] = JSON.stringify({ payment: 'GZ1', cart: 'g', until: Date.now() + 1000 });
    TestBed.inject(PayWatch).resume();
    expect(http.expectOne('/groczyPayResult').request.body).toEqual({ payment: 'GZ1', cart: 'g' });
  });

  it('does not ask for an old payment', () => {
    stored['groczy-pay'] = JSON.stringify({ payment: 'GZ1', cart: 'g', until: Date.now() - 1 });
    TestBed.inject(PayWatch).resume();
    expect(TestBed.inject(PayWatch).state()).toBe('none');
    http.expectNone('/groczyPayResult');
  });

  it('only its own answers keep Spartacus quiet', () => {
    const handler = TestBed.inject(PayErrorHandler);
    const match = (url: string) => handler.hasMatch(new HttpErrorResponse({ url, status: 409 }));
    expect(match('https://x/occ/v2/groczy/users/anonymous/carts/g/easy/pay?lang=en')).toBeTrue();
    expect(match('https://x/occ/v2/groczy/easy/pay/result')).toBeTrue();
    expect(match('https://x/occ/v2/groczy/users/anonymous/orders')).toBeFalse();
  });

  it('has the same texts in both languages', () => {
    const keys = (language: string) => Object.keys((payTranslations[language] as Record<string, Record<string, object>>)['groczyPay']['groczyPay']);
    expect(keys('hi')).toEqual(keys('en'));
  });
});
