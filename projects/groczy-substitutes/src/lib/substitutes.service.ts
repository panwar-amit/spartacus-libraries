import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ActiveCartFacade, OrderEntry } from '@spartacus/cart/base/root';
import { GlobalMessageService, GlobalMessageType, OccEndpointsService } from '@spartacus/core';
import { Observable, catchError, concatMap, filter, finalize, map, of, take, timeout } from 'rxjs';

/** One thing that can stand in for a product, as the easy extension groczysubstitutes answers */
export interface Substitute {
  code: string;
  /** So many packs stand in for one */
  quantity: number;
  /** Allergens that the product did not have */
  newAllergens?: string[];
  /** Nobody has said which allergens it has */
  allergensUnknown?: boolean;
}

/** So long SAP Commerce may take to change the cart */
const PATIENCE = 15_000;

@Injectable({ providedIn: 'root' })
export class SubstitutesService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);
  private readonly carts = inject(ActiveCartFacade);
  private readonly messages = inject(GlobalMessageService);

  /** The substitutes for a product that is sold out. None if there are none, or if the question fails: the page must work without them. */
  of(code: string): Observable<Substitute[]> {
    return this.http.get<{ products?: { code: string; substitutes: Substitute[] }[] }>(this.endpoints.buildUrl('groczySubstitutes', { queryParams: { codes: code } })).pipe(
      map(({ products }) => products?.find((product) => product.code === code)?.substitutes ?? []),
      catchError(() => of([])),
    );
  }

  /** Puts a substitute into the cart, and only then takes the sold out product away: if something fails, the customer still sees what is missing. */
  replace(entry: OrderEntry, substitute: Substitute, name: string, done: () => void): void {
    const wanted = (entry.quantity ?? 1) * substitute.quantity;
    this.quantity(substitute.code)
      .pipe(
        take(1),
        concatMap((before) => {
          this.carts.addEntry(substitute.code, wanted);
          return this.quantity(substitute.code).pipe(
            filter((now) => now > before),
            map((now) => now - before),
          );
        }),
        // SAP Commerce puts in less if there is not enough, or nothing at all
        take(1),
        timeout(PATIENCE),
        concatMap((added) => this.carts.getLastEntry(entry.product?.code ?? '').pipe(take(1), map((old) => ({ added, old })))),
        finalize(done),
      )
      .subscribe({
        next: ({ added, old }) => {
          if (old) {
            this.carts.removeEntry(old);
          }
          this.messages.add({ key: 'groczySubstitutes.replaced', params: { quantity: added, name } }, GlobalMessageType.MSG_TYPE_CONFIRMATION);
        },
        error: () => this.messages.add({ key: 'groczySubstitutes.failed' }, GlobalMessageType.MSG_TYPE_ERROR),
      });
  }

  add(substitute: Substitute): void {
    this.carts.addEntry(substitute.code, substitute.quantity);
  }

  /** So many of a product are in the cart */
  quantity(code: string): Observable<number> {
    return this.carts.getLastEntry(code).pipe(map((entry) => entry?.quantity ?? 0));
  }
}
