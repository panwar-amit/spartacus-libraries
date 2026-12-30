import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Cart } from '@spartacus/cart/base/root';
import { OCC_USER_ID_ANONYMOUS, OccEndpointsService, UserIdService } from '@spartacus/core';
import { Observable, catchError, of, switchMap, take, throwError } from 'rxjs';

export interface Slot {
  code: string;
  /** Such as 2027-01-31 */
  day: string;
  /** Such as 07:00, on the clock of the shop */
  start: string;
  end: string;
}

export interface SlotDay {
  day: string;
  windows: { code: string; start: string; end: string; available: boolean }[];
}

/** The answer of the easy extension groczyslots */
export interface SlotOffer {
  /** False: this kind of delivery has no windows to choose from */
  needed: boolean;
  days: SlotDay[];
  selected?: Slot;
  /** After a choice */
  result?: 'held' | 'full' | 'closed';
}

/** An order, as Spartacus hands it over */
export interface PlacedOrder {
  code?: string;
  guid?: string;
  created?: unknown;
}

/** Asks SAP Commerce for the windows. Only SAP Commerce knows what is free. */
@Injectable({ providedIn: 'root' })
export class SlotsService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);
  private readonly users = inject(UserIdService);

  offer(cart: Cart): Observable<SlotOffer> {
    return this.url('cartSlots', cart).pipe(switchMap((url) => this.http.get<SlotOffer>(url)));
  }

  choose(cart: Cart, code: string, day: string): Observable<SlotOffer> {
    return this.url('cartSlots', cart).pipe(switchMap((url) => this.http.put<SlotOffer>(url, { code, day })));
  }

  /** The window of an order, or undefined if it has none: the page must work without it. */
  ofOrder(order: PlacedOrder): Observable<Slot | undefined> {
    return this.url('orderSlot', order).pipe(
      switchMap((url) => this.http.get<Partial<Slot>>(url)),
      switchMap((slot) => of(slot.day ? (slot as Slot) : undefined)),
      catchError(() => of(undefined)),
    );
  }

  private url(endpoint: string, of_: { code?: string; guid?: string }): Observable<string> {
    return this.users.getUserId().pipe(
      take(1),
      switchMap((userId) => {
        // Anonymous customers know their cart and order by the long GUID only
        const id = userId === OCC_USER_ID_ANONYMOUS ? of_.guid : of_.code;
        return id ? of(this.endpoints.buildUrl(endpoint, { urlParams: { userId, id } })) : throwError(() => new Error('There is no cart or order'));
      }),
    );
  }
}
