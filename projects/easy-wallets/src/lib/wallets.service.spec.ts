import { TestBed } from '@angular/core/testing';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { BaseSiteService, ConverterService, CurrencyService, EventService, LanguageService, RoutingService, UserIdService } from '@spartacus/core';
import { OrderFacade, OrderPlacedEvent } from '@spartacus/order/root';
import { BehaviorSubject, of } from 'rxjs';
import { StripeLoader } from './stripe';
import { WalletsClient } from './wallets-client';
import { WalletProblem, WALLETS } from './wallets.model';
import { WalletsService } from './wallets.service';

const AT = { userId: 'anonymous', cartId: 'g-1' };
const REQUEST = { wallet: 'google_pay', amount: 1999 };
const ORDER = { orderCode: '1', orderGuid: 'o-1', order: { code: '1' } };

describe('WalletsService', () => {
  let client: jasmine.SpyObj<WalletsClient>;
  let next: jasmine.Spy;
  let service: WalletsService;
  const go = jasmine.createSpy('go');
  const dispatch = jasmine.createSpy('dispatch');

  beforeEach(() => {
    client = jasmine.createSpyObj('client', ['settings', 'order', 'placed']);
    client.settings.and.resolveTo({ publishableKey: 'pk', wallets: [{ id: 'google_pay', name: 'Google Pay', express: true }] });
    client.placed.and.rejectWith(new WalletProblem('NO_ORDER'));
    next = jasmine.createSpy('handleNextAction').and.resolveTo({});
    const placed = new BehaviorSubject<unknown>(undefined);
    TestBed.configureTestingModule({
      providers: [
        { provide: WALLETS, useValue: { id: 'google_pay', button: 'googlePay' }, multi: true },
        { provide: WALLETS, useValue: { id: 'apple_pay', button: 'applePay' }, multi: true },
        { provide: WalletsClient, useValue: client },
        { provide: StripeLoader, useValue: { load: () => Promise.resolve({ handleNextAction: next }) } },
        { provide: BaseSiteService, useValue: { getActive: () => of('shop') } },
        { provide: LanguageService, useValue: { getActive: () => of('en') } },
        { provide: CurrencyService, useValue: { getActive: () => of('USD') } },
        { provide: UserIdService, useValue: { takeUserId: () => of('anonymous') } },
        { provide: ActiveCartFacade, useValue: { takeActiveCartId: () => of('g-1') } },
        { provide: OrderFacade, useValue: { setPlacedOrder: (o: unknown) => placed.next(o), getOrderDetails: () => placed } },
        { provide: EventService, useValue: { dispatch } },
        { provide: RoutingService, useValue: { go } },
        { provide: ConverterService, useValue: { convert: (o: unknown) => o } },
      ],
    });
    service = TestBed.inject(WalletsService);
  });

  const problem = (code: string) => jasmine.objectContaining({ code });

  it('offers only what both the shop and the storefront have', async () => {
    expect((await service.offered()).map((w) => w.id)).toEqual(['google_pay']);
  });

  it('offers nothing if the extension is not installed, and asks again on the next page', async () => {
    client.settings.and.rejectWith(new WalletProblem('REFUSED'));
    expect(await service.offered()).toEqual([]);
    client.settings.and.resolveTo({ publishableKey: 'pk', wallets: [{ id: 'google_pay', name: 'Google Pay', express: true }] });
    expect((await service.offered()).length).toBe(1);
  });

  it('sends the same request again if the answer is lost', async () => {
    client.order.and.returnValues(Promise.reject(new WalletProblem('UNKNOWN')), Promise.resolve(ORDER));
    expect(await service.place(AT, 'g-1', REQUEST, 0)).toBe(ORDER);
    expect(client.order.calls.allArgs()).toEqual([[AT, REQUEST], [AT, REQUEST]]);
  });

  it('finds the order if the first request did work and the cart is gone', async () => {
    client.order.and.rejectWith(new WalletProblem('REFUSED'));
    client.placed.and.resolveTo(ORDER);
    expect(await service.place(AT, 'g-1', REQUEST, 0)).toBe(ORDER);
    expect(client.placed).toHaveBeenCalledWith('g-1');
  });

  it('never calls it a "no" if nobody knows', async () => {
    client.order.and.rejectWith(new WalletProblem('UNKNOWN'));
    await expectAsync(service.place(AT, 'g-1', REQUEST, 0)).toBeRejectedWith(problem('UNKNOWN'));
    expect(client.order).toHaveBeenCalledTimes(3);
  });

  it('does not repeat a clear no', async () => {
    client.order.and.rejectWith(new WalletProblem('DECLINED'));
    await expectAsync(service.place(AT, 'g-1', REQUEST, 0)).toBeRejectedWith(problem('DECLINED'));
    expect(client.order).toHaveBeenCalledTimes(1);
  });

  it('lets the bank ask, then places the order', async () => {
    client.order.and.returnValues(Promise.resolve({ action: 'BANK' as const, clientSecret: 's' }), Promise.resolve(ORDER));
    expect(await service.place(AT, 'g-1', REQUEST, 0)).toBe(ORDER);
    expect(next).toHaveBeenCalledOnceWith({ clientSecret: 's' });
  });

  it('places no order if the customer fails the check of the bank', async () => {
    client.order.and.resolveTo({ action: 'BANK', clientSecret: 's' });
    next.and.resolveTo({ error: {} });
    await expectAsync(service.place(AT, 'g-1', REQUEST, 0)).toBeRejectedWith(problem('DECLINED'));
    expect(client.order).toHaveBeenCalledTimes(1);
  });

  it('thanks as after the normal checkout', async () => {
    await service.thank(AT, ORDER);
    expect(dispatch).toHaveBeenCalledWith(jasmine.objectContaining({ cartId: 'g-1', order: { code: '1' } }), OrderPlacedEvent);
    expect(go).toHaveBeenCalledWith({ cxRoute: 'orderConfirmation' });
  });
});
