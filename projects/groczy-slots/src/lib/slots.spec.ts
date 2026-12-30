import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { GlobalMessageService, I18nTestingModule, LanguageService, OccEndpointsService, RoutingConfigService, RoutingService, SemanticPathService, UserIdService } from '@spartacus/core';
import { Observable, of } from 'rxjs';
import { OutletContextData } from '@spartacus/storefront';
import { SlotErrorHandler } from './slot-error.handler';
import { SlotPickerComponent } from './slot-picker.component';
import { SlotOfOrderComponent } from './slot-shown.component';
import { SlotTimePipe } from './slot-time.pipe';
import { SlotGuard } from './slot.guard';
import { SlotOffer, SlotsService } from './slots.service';
import { slotsTranslations } from './slots.translations';

const windows = (...free: boolean[]) => free.map((available, i) => ({ code: `w${i}`, start: '07:00', end: '10:00', available }));

describe('Delivery slots', () => {
  let http: HttpTestingController;
  let user = 'anonymous';
  let shown: object;
  const messages = { add: jasmine.createSpy('add') };
  const routing = { go: jasmine.createSpy('go') };

  beforeEach(() => {
    user = 'anonymous';
    shown = { code: '1', guid: 'g', created: '2026-12-30' };
    messages.add.calls.reset();
    routing.go.calls.reset();
    // Without its kind of delivery, as Spartacus often has it
    const cart = { code: '001', guid: 'long-guid' };
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LanguageService, useValue: { getActive: () => of('en') } },
        { provide: UserIdService, useValue: { getUserId: () => of(user) } },
        { provide: OccEndpointsService, useValue: { buildUrl: (name: string, { urlParams }: { urlParams: Record<string, string> }) => `/${name}/${urlParams['id']}` } },
        { provide: ActiveCartFacade, useValue: { getActive: () => of(cart), takeActive: () => of(cart) } },
        { provide: OutletContextData, useFactory: () => ({ context$: of(shown) }) },
        { provide: GlobalMessageService, useValue: messages },
        { provide: RoutingService, useValue: routing },
        { provide: RoutingConfigService, useValue: { getRouteConfig: (name: string) => ({ paths: [name === 'checkoutReviewOrder' ? 'checkout/review-order' : 'checkout/payment-details'] }) } },
        { provide: SemanticPathService, useValue: { transform: () => ['/', 'checkout', 'delivery-mode'] } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  function open(offer: Partial<SlotOffer>) {
    const page = TestBed.createComponent(SlotPickerComponent);
    page.detectChanges();
    http.expectOne('/cartSlots/long-guid').flush({ needed: true, days: [], ...offer });
    page.detectChanges();
    const root: HTMLElement = page.nativeElement;
    return { page, root, buttons: (kind: string) => [...root.querySelectorAll<HTMLButtonElement>(`.${kind}`)] };
  }

  it('shows the first day that has a free time, and nothing is chosen before the customer does it', () => {
    const { root, buttons } = open({ days: [{ day: '2027-01-01', windows: windows(false) }, { day: '2027-01-02', windows: windows(false, true) }] });
    expect(buttons('day').map((day) => day.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(buttons('time').map((time) => [time.disabled, time.getAttribute('aria-pressed')])).toEqual([[true, 'false'], [false, 'false']]);
    expect(root.textContent).toContain('groczySlots.choose');
    http.verify();
  });

  it('holds a time, and says so only after SAP Commerce has said yes', () => {
    const days = [{ day: '2027-01-01', windows: windows(true) }];
    const { page, root, buttons } = open({ days });
    buttons('time')[0].click();
    page.detectChanges();
    expect(buttons('time')[0].disabled).toBeTrue();
    expect(root.textContent).not.toContain('groczySlots.chosen');
    http.expectOne('/cartSlots/long-guid').flush({ needed: true, days, result: 'held', selected: { code: 'w0', day: '2027-01-01', start: '07:00', end: '10:00' } });
    page.detectChanges();
    expect(buttons('time')[0].getAttribute('aria-pressed')).toBe('true');
    expect(root.textContent).toContain('groczySlots.chosen');
  });

  it('sends the code and the day of the time', () => {
    const { buttons } = open({ days: [{ day: '2027-01-01', windows: windows(true) }, { day: '2027-01-02', windows: windows(true) }] });
    buttons('day')[1].click();
    buttons('time')[0].click();
    const { request } = http.expectOne('/cartSlots/long-guid');
    expect([request.method, request.body]).toEqual(['PUT', { code: 'w0', day: '2027-01-02' }]);
  });

  it('tells a customer who was too late, and shows what is free now', () => {
    const { page, root, buttons } = open({ days: [{ day: '2027-01-01', windows: windows(true, true) }] });
    buttons('time')[0].click();
    http.expectOne('/cartSlots/long-guid').flush({ needed: true, days: [{ day: '2027-01-01', windows: windows(false, true) }], result: 'full' });
    page.detectChanges();
    expect(root.textContent).toContain('groczySlots.gone');
    expect(buttons('time').map((time) => time.disabled)).toEqual([true, false]);
  });

  it('keeps the old choice when the network fails', () => {
    const selected = { code: 'w0', day: '2027-01-01', start: '07:00', end: '10:00' };
    const { page, root, buttons } = open({ days: [{ day: '2027-01-01', windows: windows(true, true) }], selected });
    buttons('time')[1].click();
    http.expectOne('/cartSlots/long-guid').flush('', { status: 500, statusText: 'Error' });
    page.detectChanges();
    expect(root.textContent).toContain('groczySlots.error');
    expect(buttons('time').map((time) => time.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(buttons('time')[1].disabled).toBeFalse();
  });

  it('shows nothing for a delivery without windows', () => {
    expect(open({ needed: false }).root.textContent?.trim()).toBe('');
  });

  it('says so when everything is booked', () => {
    expect(open({}).root.textContent).toContain('groczySlots.none');
  });

  it('uses the short code of the cart for a customer who is signed in', () => {
    user = 'current';
    TestBed.inject(SlotsService).offer({ code: '001', guid: 'long-guid' }).subscribe();
    expect(http.match('/cartSlots/001').length).toBe(1);
  });

  it('an order from before there were windows has none', () => {
    const seen: unknown[] = [];
    TestBed.inject(SlotsService).ofOrder({ code: '1', guid: 'g' }).subscribe((slot) => seen.push(slot));
    http.expectOne('/orderSlot/g').flush({});
    expect(seen).toEqual([undefined]);
  });

  it('shows the time of an order beside its summary', () => {
    const page = TestBed.createComponent(SlotOfOrderComponent);
    page.detectChanges();
    http.expectOne('/orderSlot/g').flush({ code: 'w0', day: '2027-01-01', start: '07:00', end: '10:00' });
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('1 Jan');
  });

  it('asks nothing for the summary of a cart', () => {
    shown = { code: '1', guid: 'g' };
    TestBed.createComponent(SlotOfOrderComponent).detectChanges();
    http.expectNone('/orderSlot/g');
    expect().nothing();
  });

  describe('before the payment', () => {
    function visit(url: string, offer?: Partial<SlotOffer>) {
      let result: unknown;
      (TestBed.inject(SlotGuard).canActivate({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot) as Observable<unknown>).subscribe((answer) => (result = answer));
      if (offer) {
        http.expectOne('/cartSlots/long-guid').flush(offer);
      }
      http.verify();
      return result instanceof UrlTree ? result.toString() : result;
    }

    it('sends a customer without a time back', () => {
      expect(visit('/en/checkout/payment-details?x=1', { needed: true, days: [] })).toBe('/checkout/delivery-mode');
      expect(messages.add).toHaveBeenCalled();
    });

    it('lets a customer with a time go on, and one who needs none', () => {
      expect(visit('/en/checkout/review-order', { needed: true, days: [], selected: { code: 'w0', day: '2027-01-01', start: '07:00', end: '10:00' } })).toBeTrue();
      expect(visit('/en/checkout/review-order', { needed: false, days: [] })).toBeTrue();
    });

    it('does not ask on the other pages of the checkout', () => {
      expect(visit('/en/checkout/delivery-mode')).toBeTrue();
    });
  });

  it('takes care of a refused order only if its window was the reason', () => {
    const handler = TestBed.inject(SlotErrorHandler);
    const refused = (reason: string) => new HttpErrorResponse({ status: 400, error: { errors: [{ reason, type: 'GenericValidationError' }] } });
    expect(handler.hasMatch(refused('groczySlotGone'))).toBeTrue();
    expect(handler.hasMatch(refused('noStock'))).toBeFalse();
    expect(handler.hasMatch(new HttpErrorResponse({ status: 400 }))).toBeFalse();
    handler.handleError(null as never, refused('groczySlotGone'));
    expect(routing.go).toHaveBeenCalledWith({ cxRoute: 'checkoutDeliveryMode' });
  });

  it('writes the day and the time of the shop', () => {
    const text = new SlotTimePipe().transform({ day: '2027-01-01', start: '07:00', end: '22:30' }, 'en').replace(/\u202f/g, ' ');
    expect(text).toMatch(/^Fri,? 1 Jan, 7:00 am – 10:30 pm$/i);
    expect(new SlotTimePipe().transform({ day: '2027-01-01' }, 'hi')).toContain('जन');
  });

  it('has the same texts in both languages', () => {
    const keys = (language: string) => Object.keys((slotsTranslations[language] as never)['groczySlots']['groczySlots']);
    expect(keys('hi')).toEqual(keys('en'));
  });
});
