import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActiveCartFacade, AddCartVoucherFailEvent, CartAddEntryFailEvent, CartAddEntrySuccessEvent, CartVoucherFacade } from '@spartacus/cart/base/root';
import { AuthService, CxEvent, EventService, OccEndpointsService, RoutingService } from '@spartacus/core';
import { filter, of, Subject } from 'rxjs';
import { AssistantActions } from './assistant-actions';
import { AssistantAction } from './shopping-assistant.model';

describe('AssistantActions', () => {
  let events: Subject<CxEvent>;
  let cart: jasmine.SpyObj<ActiveCartFacade>;
  let vouchers: jasmine.SpyObj<CartVoucherFacade>;
  let routing: jasmine.SpyObj<RoutingService>;
  let http: jasmine.SpyObj<HttpClient>;
  let signedIn: boolean;
  let entries: object[];

  const run = (name: string, args: AssistantAction['arguments'] = {}) => TestBed.inject(AssistantActions).run({ id: '1', name, arguments: args });
  const event = <T extends CxEvent>(type: new () => T, data: Partial<T>) => Object.assign(new type(), data);

  beforeEach(() => {
    events = new Subject();
    signedIn = false;
    entries = [{ entryNumber: 0, quantity: 1, product: { code: '7', name: 'Camera' } }];
    cart = jasmine.createSpyObj('ActiveCartFacade', ['addEntry', 'updateEntry', 'removeEntry', 'isStable', 'getActive']);
    cart.isStable.and.returnValue(of(true));
    cart.getActive.and.callFake(() => of({ entries, totalPrice: { formattedValue: '$5' } }));
    vouchers = jasmine.createSpyObj('CartVoucherFacade', ['addVoucher']);
    routing = jasmine.createSpyObj('RoutingService', ['go']);
    http = jasmine.createSpyObj('HttpClient', ['get']);
    TestBed.configureTestingModule({
      providers: [
        { provide: ActiveCartFacade, useValue: cart },
        { provide: CartVoucherFacade, useValue: vouchers },
        { provide: RoutingService, useValue: routing },
        { provide: HttpClient, useValue: http },
        { provide: OccEndpointsService, useValue: { buildUrl: (name: string) => name } },
        { provide: AuthService, useValue: { isUserLoggedIn: () => of(signedIn) } },
        { provide: EventService, useValue: { get: (type: new () => CxEvent) => events.pipe(filter((e) => e instanceof type)) } },
      ],
    });
  });

  it('tells how many the shop really added', async () => {
    cart.addEntry.and.callFake(() => events.next(event(CartAddEntrySuccessEvent, { productCode: '7', quantity: 5, quantityAdded: 2 })));
    const { result, entry } = await run('add_to_cart', { sku: '7', quantity: 5, name: 'Camera' });
    expect(result).toEqual(jasmine.objectContaining({ ok: true, data: jasmine.objectContaining({ added: 2 }) }));
    expect(entry).toEqual(jasmine.objectContaining({ params: { quantity: 2, name: 'Camera' } }));
  });

  it('says nothing was added if the stock is empty or the shop refuses', async () => {
    cart.addEntry.and.callFake(() => events.next(event(CartAddEntrySuccessEvent, { productCode: '7', quantity: 1, quantityAdded: 0 })));
    expect((await run('add_to_cart', { sku: '7', quantity: 1 })).result.ok).toBeFalse();
    cart.addEntry.and.callFake(() => events.next(event(CartAddEntryFailEvent, { productCode: '7' })));
    const refused = await run('add_to_cart', { sku: '7', quantity: 1 });
    expect(refused.result.ok).toBeFalse();
    expect(refused.entry).toBeUndefined();
  });

  it('does not change a product that is not in the cart', async () => {
    expect((await run('set_cart_quantity', { sku: '8', quantity: 2 })).result.ok).toBeFalse();
    expect(cart.updateEntry).not.toHaveBeenCalled();
  });

  it('explains a refused code to a guest', async () => {
    vouchers.addVoucher.and.callFake(() => events.next(event(AddCartVoucherFailEvent, {})));
    expect(JSON.stringify((await run('apply_voucher', { code: 'X' })).result.data)).toContain('not signed in');
  });

  it('opens the checkout only with something in the cart, and for a guest only after the answer', async () => {
    const guest = await run('open_page', { page: 'checkout' });
    expect(routing.go).not.toHaveBeenCalled();
    guest.leave?.();
    expect(routing.go).toHaveBeenCalledOnceWith(jasmine.objectContaining({ cxRoute: 'checkout' }));
    entries = [];
    expect((await run('open_page', { page: 'checkout' })).result.ok).toBeFalse();
  });

  it('does nothing that it does not know, also not a page', async () => {
    expect((await run('pay')).result.ok).toBeFalse();
    expect((await run('open_page', { page: 'constructor' })).result.ok).toBeFalse();
    expect(routing.go).not.toHaveBeenCalled();
  });

  it('shows orders only after the sign-in, and gives no address or payment to the assistant', async () => {
    expect((await run('get_order', { orderCode: '1' })).result.ok).toBeFalse();
    expect(http.get).not.toHaveBeenCalled();
    signedIn = true;
    http.get.and.returnValue(of({ code: '1', deliveryAddress: { line1: 'Secret 1' }, paymentInfo: { cardNumber: '***1' }, user: { uid: 'a' } }));
    const data = JSON.stringify((await run('get_order', { orderCode: '1' })).result.data);
    expect(data).toContain('"order_code":"1"');
    expect(data).not.toMatch(/Secret|\*\*\*|uid/);
  });
});
