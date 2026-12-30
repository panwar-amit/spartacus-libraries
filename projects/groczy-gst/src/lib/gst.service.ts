import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Cart } from '@spartacus/cart/base/root';
import { OCC_USER_ID_ANONYMOUS, OccEndpointsService, UserIdService } from '@spartacus/core';
import { Observable, catchError, of, switchMap, take } from 'rxjs';

/** What was sold at one rate. Either cgst with sgst or utgst, or igst, or none of them while the address is not known. */
export interface GstBand {
  code: string;
  rate: number;
  gross: number;
  taxable: number;
  tax: number;
  cgst?: number;
  sgst?: number;
  utgst?: number;
  igst?: number;
}

/** The answer of the easy extension groczygst */
export interface GstStatement {
  currency: string;
  total: number;
  taxable: number;
  tax: number;
  bands: GstBand[];
}

/** A cart, or an order: only an order has a day on which it was made */
export type CartOrOrder = Cart & { created?: unknown; guid?: string };

/** Asks SAP Commerce for the tax. The storefront never works out a tax itself. */
@Injectable({ providedIn: 'root' })
export class GstService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);
  private readonly users = inject(UserIdService);

  /** The statement, or undefined if there is none: the page must work without it. */
  statement(of_: CartOrOrder): Observable<GstStatement | undefined> {
    return this.users.getUserId().pipe(
      take(1),
      switchMap((userId) => {
        // Anonymous customers know their cart and order by the long GUID only
        const id = userId === OCC_USER_ID_ANONYMOUS ? of_.guid : of_.code;
        if (!id) {
          return of(undefined);
        }
        const endpoint = of_.created ? 'orderGst' : 'cartGst';
        return this.http.get<GstStatement>(this.endpoints.buildUrl(endpoint, { urlParams: { userId, id } }));
      }),
      catchError(() => of(undefined)),
    );
  }
}
