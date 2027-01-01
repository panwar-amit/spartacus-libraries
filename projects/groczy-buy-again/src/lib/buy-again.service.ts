import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { OCC_USER_ID_ANONYMOUS, OccEndpointsService, UserIdService } from '@spartacus/core';
import { Observable, of, switchMap, map } from 'rxjs';

/** The answer of the easy extension groczybuyagain, the usual things first */
export interface BoughtProduct {
  code: string;
  /** In so many orders */
  orders: number;
  /** The day of the newest order */
  last: string;
}

@Injectable({ providedIn: 'root' })
export class BuyAgainService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);
  private readonly users = inject(UserIdService);

  /** Empty for guests, without a request: nobody knows what they have bought. */
  products(): Observable<BoughtProduct[]> {
    return this.users.getUserId().pipe(
      switchMap((userId) =>
        userId === OCC_USER_ID_ANONYMOUS
          ? of([])
          : this.http.get<{ products?: BoughtProduct[] }>(this.endpoints.buildUrl('groczyBuyAgain', { urlParams: { userId } })).pipe(map(({ products }) => products ?? [])),
      ),
    );
  }
}
