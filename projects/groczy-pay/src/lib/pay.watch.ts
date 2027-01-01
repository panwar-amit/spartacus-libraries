import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { ConverterService, EventService, RoutingService, UserIdService, WindowRef } from '@spartacus/core';
import { Order, ORDER_NORMALIZER, OrderFacade, OrderPlacedEvent } from '@spartacus/order/root';
import { filter, firstValueFrom, take } from 'rxjs';
import { PayResult, PayService } from './pay.service';

interface Watched {
  payment: string;
  cart: string;
  until: number;
}

/** late: nobody knows yet. The shop goes on asking, also when this page is closed. */
export type PayState = 'none' | 'waiting' | 'failed' | 'payingBack' | 'late';

const STORED = 'groczy-pay';
const MINUTE = 60_000;

/**
 * Asks the shop until the payment is clear. It belongs to no page, and the numbers stay in the browser's tab: phones often close a page while
 * the customer pays in another app.
 */
@Injectable({ providedIn: 'root' })
export class PayWatch {
  private readonly service = inject(PayService);
  private readonly orders = inject(OrderFacade);
  private readonly events = inject(EventService);
  private readonly routing = inject(RoutingService);
  private readonly users = inject(UserIdService);
  private readonly converter = inject(ConverterService);
  private readonly storage = inject(WindowRef).sessionStorage;
  private readonly now = signal<PayState>('none');
  readonly state = this.now.asReadonly();
  /** Paytm's window lets the customer try again, so "failed" only counts when it is closed. */
  private windowOpen = false;
  private round = 0;
  pause = 3000;

  /** After the page was loaded again */
  resume(): void {
    try {
      const watched = JSON.parse(this.storage?.getItem(STORED) ?? 'null') as Watched | null;
      if (watched?.payment && watched.cart && watched.until > Date.now()) {
        void this.watch(watched);
      }
    } catch {
      this.storage?.removeItem(STORED);
    }
  }

  begin(payment: string, cart: string, windowOpen: boolean): void {
    this.windowOpen = windowOpen;
    const watched = { payment, cart, until: Date.now() + 20 * MINUTE };
    this.storage?.setItem(STORED, JSON.stringify(watched));
    void this.watch(watched);
  }

  /** The customer closed Paytm's window, with or without paying. The shop knows which. */
  closed(): void {
    this.windowOpen = false;
  }

  /** The customer wants another way. If the money arrives all the same, the shop places the order or pays it back. */
  stop(): void {
    this.round++;
    this.end('none');
  }

  private async watch(watched: Watched): Promise<void> {
    const mine = ++this.round;
    this.now.set('waiting');
    while (Date.now() < watched.until) {
      let result: PayResult | undefined;
      try {
        result = await this.service.result(watched);
      } catch (e) {
        if (e instanceof HttpErrorResponse && e.status === 404 && mine === this.round) {
          return this.end('none');
        }
        // No answer is not a no
      }
      if (mine !== this.round) {
        return;
      }
      if (result?.state === 'ORDERED') {
        this.end('none');
        return this.thank(watched.cart, result.order as Order);
      }
      if (result?.state === 'PAYING_BACK') {
        return this.end('payingBack');
      }
      if (result?.state === 'FAILED' && !this.windowOpen) {
        return this.end('failed');
      }
      await new Promise((wait) => setTimeout(wait, this.pause));
      if (mine !== this.round) {
        return;
      }
    }
    this.end('late');
  }

  private end(state: PayState): void {
    this.storage?.removeItem(STORED);
    this.now.set(state);
  }

  /** The page that thanks for the order, as after the normal checkout */
  private async thank(cart: string, answer: Order): Promise<void> {
    const order = this.converter.convert(answer, ORDER_NORMALIZER) as Order;
    const userId = await firstValueFrom(this.users.takeUserId());
    this.orders.setPlacedOrder(order);
    await firstValueFrom(this.orders.getOrderDetails().pipe(filter(Boolean), take(1)));
    this.events.dispatch({ userId, cartId: cart, cartCode: cart, order }, OrderPlacedEvent);
    this.routing.go({ cxRoute: 'orderConfirmation' });
  }
}
