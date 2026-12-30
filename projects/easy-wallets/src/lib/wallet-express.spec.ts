import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GlobalMessageService } from '@spartacus/core';
import { minor } from './minor';
import { ConfirmEvent, DeliveryEvent } from './stripe';
import { WalletExpress } from './wallet-express';
import { WalletErrorHandler } from './wallet-messages';
import { WalletsClient } from './wallets-client';
import { CartAddress, WalletProblem } from './wallets.model';
import { WalletsService } from './wallets.service';

const AT = { userId: 'current', cartId: '7' };
const HOME = { line1: '1 Main Street', city: 'New York', state: 'NY', postal_code: '10001', country: 'US' };

@Component({ template: '' })
class BuyComponent extends WalletExpress {
  readonly left: CartAddress[] = [];
  readonly fake = { total: jasmine.createSpy('total'), paymentMethod: () => Promise.resolve('pm_1') };
  protected cartToBuy = () => Promise.resolve(AT);
  protected firstAmount = () => 1000;
  protected override abandoned(cart: CartAddress): void {
    this.left.push(cart);
  }
}

describe('Buy with', () => {
  let client: jasmine.SpyObj<WalletsClient>;
  let service: jasmine.SpyObj<WalletsService>;
  let buy: BuyComponent;
  const add = jasmine.createSpy('add');

  beforeEach(() => {
    add.calls.reset();
    client = jasmine.createSpyObj('client', ['delivery', 'cart']);
    service = jasmine.createSpyObj('service', ['offered', 'place', 'thank']);
    service.offered.and.resolveTo([]);
    service.place.and.resolveTo({ orderCode: '1' });
    service.thank.and.resolveTo();
    client.cart.and.resolveTo({ guid: 'g-7', amount: 1000, currency: 'USD', digits: 2 });
    client.delivery.and.resolveTo({
      amount: 1799,
      currency: 'USD',
      selected: 'standard',
      options: [
        { id: 'premium', name: 'Premium', description: '', amount: 1499 },
        { id: 'standard', name: 'Standard', description: '', amount: 799 },
      ],
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: WalletsClient, useValue: client },
        { provide: WalletsService, useValue: service },
        { provide: GlobalMessageService, useValue: { add } },
      ],
    });
    buy = TestBed.createComponent(BuyComponent).componentInstance;
    Object.defineProperty(buy, 'buttons', { value: () => buy.fake });
    buy.open({ expressPaymentType: 'google_pay', resolve: () => undefined, reject: () => undefined });
  });

  const delivery = (more: Partial<DeliveryEvent> = {}) =>
    ({ address: HOME, resolve: jasmine.createSpy('resolve'), reject: jasmine.createSpy('reject'), ...more }) as DeliveryEvent & {
      resolve: jasmine.Spy;
      reject: jasmine.Spy;
    };
  const confirm = () =>
    ({
      expressPaymentType: 'google_pay',
      billingDetails: { email: 'ann.lee@example.com', name: 'A LEE', phone: '+1 212 555 0100' },
      shippingAddress: { name: 'Ann Lee', address: HOME },
      paymentFailed: jasmine.createSpy('paymentFailed'),
    }) as ConfirmEvent & { paymentFailed: jasmine.Spy };

  it('shows the total and the delivery modes for the address, the chosen one first', async () => {
    const e = delivery();
    await buy.deliverTo(e);
    expect(buy.fake.total).toHaveBeenCalledWith(1799);
    expect(e.resolve.calls.mostRecent().args[0].shippingRates.map((r: { id: string }) => r.id)).toEqual(['standard', 'premium']);
  });

  it('orders with the address and contact of the wallet, and the total that it showed', async () => {
    await buy.deliverTo(delivery());
    await buy.deliverBy(delivery({ shippingRate: { id: 'standard', displayName: '', amount: 1 } }));
    expect(client.delivery).toHaveBeenCalledWith(AT, 'google_pay', HOME, 'standard');
    await buy.buy(confirm());
    expect(service.place).toHaveBeenCalledOnceWith(AT, 'g-7', {
      wallet: 'google_pay',
      amount: 1799,
      paymentMethod: 'pm_1',
      express: { contact: { email: 'ann.lee@example.com', name: 'Ann Lee', phone: '+1 212 555 0100' }, address: HOME, deliveryMode: 'standard' },
    });
    expect(service.thank).toHaveBeenCalled();
    await buy.close();
    expect(buy.left).toEqual([]); // a cart that became an order is not removed
  });

  it('says it if the shop does not deliver there, and then takes no payment', async () => {
    client.delivery.and.rejectWith(new WalletProblem('NO_DELIVERY'));
    const e = delivery();
    await buy.deliverTo(e);
    expect(e.reject).toHaveBeenCalled();
    expect(add.calls.mostRecent().args[0]).toEqual({ key: 'easyWallets.problem.NO_DELIVERY' });
    const c = confirm();
    await buy.buy(c);
    expect(c.paymentFailed).toHaveBeenCalled();
    expect(service.place).not.toHaveBeenCalled();
  });

  it('closes the wallet with an error if the card is declined, and has a text for unknown codes', async () => {
    await buy.deliverTo(delivery());
    service.place.and.rejectWith(new WalletProblem('SOMETHING_NEW'));
    const c = confirm();
    await buy.buy(c);
    expect(c.paymentFailed).toHaveBeenCalled();
    expect(add.calls.mostRecent().args[0]).toEqual({ key: 'easyWallets.problem.REFUSED' });
    expect(buy.busy()).toBeFalse();
  });

  it('gives the cart back if the customer closes the wallet', async () => {
    await buy.close();
    expect(buy.left).toEqual([AT]);
  });

  it('counts in the smallest unit of each currency', () => {
    expect([minor(19.99, 'USD'), minor(1000, 'JPY'), minor(1.1, 'KWD'), minor(undefined, 'USD'), minor(5, '')]).toEqual([1999, 1000, 1100, 0, 0]);
  });

  it('keeps general messages away only from its own requests', () => {
    const handler = TestBed.inject(WalletErrorHandler);
    const match = (url: string) => handler.hasMatch({ url, error: {} } as never);
    expect(match('/occ/v2/shop/users/current/carts/7/easy/wallets/order')).toBeTrue();
    expect(match('/occ/v2/shop/easy/wallets')).toBeTrue();
    expect(match('/occ/v2/shop/users/current/orders')).toBeFalse();
  });
});
