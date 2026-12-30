import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  ActiveCartFacade,
  AddCartVoucherFailEvent,
  AddCartVoucherSuccessEvent,
  Cart,
  CartAddEntryFailEvent,
  CartAddEntrySuccessEvent,
  CartRemoveEntryFailEvent,
  CartRemoveEntrySuccessEvent,
  CartUpdateEntryFailEvent,
  CartUpdateEntrySuccessEvent,
  CartVoucherFacade,
} from '@spartacus/cart/base/root';
import { AuthService, EventService, OccEndpointsService, RoutingService, UrlCommands } from '@spartacus/core';
import { Order, OrderHistoryList } from '@spartacus/order/root';
import { filter, firstValueFrom, map, merge, Observable, switchMap, take, timeout } from 'rxjs';
import { ActionResult, AssistantAction, ChatEntry } from './shopping-assistant.model';

const WAIT = 20_000;

/** A result for the assistant, and what the customer sees of it. */
export interface Outcome {
  result: ActionResult;
  entry?: ChatEntry;
  /** Goes to a page outside of the storefront, for example the sign-in of SAP Commerce. For the end of the answer, because the chat stops there. */
  leave?: () => void;
}

/**
 * Does what the assistant asks for, with the customer's own cart and sign-in. Uses the same services as the pages, so the
 * mini cart and the cart page change too. There is nothing here that pays, orders or changes an address.
 */
@Injectable({ providedIn: 'root' })
export class AssistantActions {
  private readonly cart = inject(ActiveCartFacade);
  private readonly vouchers = inject(CartVoucherFacade);
  private readonly events = inject(EventService);
  private readonly routing = inject(RoutingService);
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly occ = inject(OccEndpointsService);

  async run(action: AssistantAction): Promise<Outcome> {
    const a = action.arguments;
    try {
      switch (action.name) {
        case 'get_cart':
          return { result: { ok: true, data: await this.readCart() } };
        case 'add_to_cart':
          return await this.add(a.sku ?? '', a.quantity ?? 1, a.name ?? a.sku ?? '');
        case 'set_cart_quantity':
          return await this.change(a.sku ?? '', a.quantity ?? 0);
        case 'apply_voucher':
          return await this.redeem(a.code ?? '');
        case 'open_page':
          return await this.open(a);
        case 'list_orders':
          return await this.orders();
        case 'get_order':
          return await this.order(a.orderCode ?? '');
        default:
          return refused('The storefront cannot do this');
      }
    } catch {
      return refused('The shop did not answer, so it is not known whether this was done. Read the cart before you say anything about it.');
    }
  }

  async add(sku: string, quantity: number, name: string): Promise<Outcome> {
    const done = this.first(
      this.events.get(CartAddEntrySuccessEvent).pipe(filter((e) => e.productCode === sku)),
      this.events.get(CartAddEntryFailEvent).pipe(filter((e) => e.productCode === sku)),
    );
    this.cart.addEntry(sku, quantity);
    const event = await done;
    const added = event instanceof CartAddEntrySuccessEvent ? (event.quantityAdded ?? quantity) : 0;
    if (!added) {
      return refused('The shop did not add it. Perhaps there is not enough stock');
    }
    return {
      result: { ok: true, data: { added, name, cart: await this.readCart() } },
      entry: { kind: 'done', key: 'added', params: { quantity: added, name }, route: 'cart' },
    };
  }

  private async change(sku: string, quantity: number): Promise<Outcome> {
    const entry = (await this.stableCart()).entries?.find((e) => e.product?.code === sku);
    if (entry?.entryNumber === undefined) {
      return refused('This product is not in the cart');
    }
    const name = entry.product?.name ?? sku;
    const done = quantity
      ? this.first(this.events.get(CartUpdateEntrySuccessEvent), this.events.get(CartUpdateEntryFailEvent))
      : this.first(this.events.get(CartRemoveEntrySuccessEvent), this.events.get(CartRemoveEntryFailEvent));
    if (quantity) {
      this.cart.updateEntry(entry.entryNumber, quantity);
    } else {
      this.cart.removeEntry(entry);
    }
    const event = await done;
    if (event instanceof CartUpdateEntryFailEvent || event instanceof CartRemoveEntryFailEvent) {
      return refused('The shop did not change the cart');
    }
    const cart = await this.readCart();
    // The shop can give less than was asked for, for example if the stock ends.
    const now = cart.entries.find((e) => e.sku === sku)?.quantity ?? 0;
    return {
      result: { ok: true, data: { quantity_now: now, name, cart } },
      entry: { kind: 'done', key: now ? 'changed' : 'removed', params: { quantity: now, name }, route: 'cart' },
    };
  }

  private async redeem(code: string): Promise<Outcome> {
    const cart = await this.stableCart();
    if (!cart.entries?.length) {
      return refused('The cart is empty. A voucher needs a product in the cart');
    }
    const done = this.first(this.events.get(AddCartVoucherSuccessEvent), this.events.get(AddCartVoucherFailEvent));
    this.vouchers.addVoucher(code);
    if ((await done) instanceof AddCartVoucherFailEvent) {
      return refused(
        (await firstValueFrom(this.auth.isUserLoggedIn()))
          ? 'The shop does not accept this code'
          : 'The shop did not accept this code. The customer is not signed in, and many shops take codes only after the sign-in',
      );
    }
    return {
      result: { ok: true, data: { cart: await this.readCart() } },
      entry: { kind: 'done', key: 'voucher', params: { code }, route: 'cart' },
    };
  }

  private async open(a: AssistantAction['arguments']): Promise<Outcome> {
    const commands: Record<string, UrlCommands> = {
      product: { cxRoute: 'product', params: { code: a.sku, name: a.name } },
      search: { cxRoute: 'search', params: { query: a.query } },
      cart: { cxRoute: 'cart' },
      checkout: { cxRoute: 'checkout' },
      orders: { cxRoute: 'orders' },
      order: { cxRoute: 'orderDetails', params: { code: a.orderCode } },
      sign_in: { cxRoute: 'login' },
    };
    const page = a.page ?? '';
    if (!Object.hasOwn(commands, page)) {
      return refused('There is no such page');
    }
    if (page === 'checkout' && !(await this.stableCart()).entries?.length) {
      return refused('The cart is empty, so there is nothing to pay');
    }
    const signedIn = await firstValueFrom(this.auth.isUserLoggedIn());
    if ((page === 'orders' || page === 'order') && !signedIn) {
      return notSignedIn();
    }
    const signInFirst = !signedIn && (page === 'checkout' || page === 'sign_in');
    if (!signInFirst) {
      await this.routing.go(commands[page]);
    }
    const note = page === 'checkout' && signInFirst ? { note: 'The shop asks the customer to sign in first' } : {};
    return {
      result: { ok: true, data: { opened: page, ...note } },
      entry: { kind: 'done', key: `opened.${page}` },
      leave: signInFirst ? () => void this.routing.go(commands[page]) : undefined,
    };
  }

  private async orders(): Promise<Outcome> {
    if (!(await firstValueFrom(this.auth.isUserLoggedIn()))) {
      return notSignedIn();
    }
    const list = await this.read<OrderHistoryList>('assistantOrders');
    const orders = (list.orders ?? []).map((o) => ({
      order_code: o.code,
      placed: o.placed,
      status: o.statusDisplay ?? o.status,
      total: o.total?.formattedValue,
    }));
    // The shop lists an order only after its own order process has looked at it, about a minute later.
    const note = 'A new order is listed here only some minutes after it was placed';
    return { result: { ok: true, data: { orders, note } } };
  }

  private async order(orderCode: string): Promise<Outcome> {
    if (!(await firstValueFrom(this.auth.isUserLoggedIn()))) {
      return notSignedIn();
    }
    const o = await this.read<Order>('assistantOrder', { orderCode });
    // No name, address or payment: the assistant does not need them.
    const data = {
      order_code: o.code,
      placed: o.created,
      status: o.statusDisplay ?? o.status,
      total: o.totalPriceWithTax?.formattedValue,
      products: o.entries?.slice(0, 20).map((e) => ({ sku: e.product?.code, name: e.product?.name, quantity: e.quantity })),
      parcels: o.consignments?.slice(0, 10).map((c) => ({ status: c.status, sent: c.statusDate, tracking: c.trackingID })),
    };
    return { result: { ok: true, data } };
  }

  /** Straight from OCC. Spartacus adds the customer's token, which never goes to the assistant. */
  private read<T>(endpoint: string, urlParams: object = {}): Promise<T> {
    const url = this.occ.buildUrl(endpoint, { urlParams: { ...urlParams, userId: 'current' } });
    return firstValueFrom(this.http.get<T>(url).pipe(timeout(WAIT)));
  }

  private stableCart(): Promise<Cart> {
    return firstValueFrom(
      this.cart.isStable().pipe(
        filter((stable) => stable),
        switchMap(() => this.cart.getActive()),
        map((cart) => cart ?? {}),
        timeout(WAIT),
      ),
    );
  }

  private async readCart() {
    const cart = await this.stableCart();
    const entries = (cart.entries ?? []).slice(0, 30).map((e) => ({
      sku: e.product?.code,
      name: e.product?.name,
      quantity: e.quantity,
      total: e.totalPrice?.formattedValue,
    }));
    return { entries, total: cart.totalPrice?.formattedValue, vouchers: cart.appliedVouchers?.map((v) => v.voucherCode) };
  }

  /** The first of these events from now on. Asked before the change, so a quick answer is not missed. */
  private first<T>(...events: Observable<T>[]): Promise<T> {
    return firstValueFrom(merge(...events).pipe(take(1), timeout(WAIT)));
  }
}

function refused(error: string): Outcome {
  return { result: { ok: false, data: { error } } };
}

function notSignedIn(): Outcome {
  return refused('The customer is not signed in. Offer to open the sign-in page');
}
