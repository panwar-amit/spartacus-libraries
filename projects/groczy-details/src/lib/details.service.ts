import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CurrencyService, LanguageService, OccEndpointsService } from '@spartacus/core';
import { Observable, Subject, bufferWhen, catchError, combineLatest, filter, map, mergeMap, of, share, switchMap, take, timer } from 'rxjs';

export interface UnitPrice {
  value: number;
  currencyIso: string;
  /** In the language of the page, such as "kg" */
  unit: string;
}

/** The answer of the easy extension groczydetails. What nobody has entered is missing. */
export interface ProductDetails {
  code: string;
  diet?: string;
  /** Empty: somebody has checked that there are none. Missing: nobody knows. */
  allergens?: string[];
  shelfLifeDays?: number;
  unitPrice?: UnitPrice;
}

type Answer = Map<string, ProductDetails>;

/** So many the service takes at once */
const MOST = 50;

/** Asks SAP Commerce for the details. A page with 20 products makes one request, not 20. */
@Injectable({ providedIn: 'root' })
export class DetailsService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);
  private readonly context$ = combineLatest([inject(LanguageService).getActive(), inject(CurrencyService).getActive()]).pipe(map((parts) => parts.join()));
  private readonly asked = new Subject<string>();
  private readonly answers$ = this.asked.pipe(
    // The products of a page ask one after the other. This waits until all have.
    bufferWhen(() => this.asked.pipe(switchMap(() => timer(20)), take(1))),
    map((codes) => [...new Set(codes)]),
    mergeMap((codes) => Array.from({ length: Math.ceil(codes.length / MOST) }, (_, part) => codes.slice(part * MOST, (part + 1) * MOST))),
    mergeMap((codes) => this.load(codes).pipe(map((found) => ({ codes, found })))),
    share(),
  );

  constructor() {
    this.answers$.subscribe();
  }

  /** The details, or undefined if there are none: the page must work without them. */
  details(code: string): Observable<ProductDetails | undefined> {
    return this.context$.pipe(
      switchMap(
        () =>
          new Observable<ProductDetails | undefined>((seen) => {
            const waiting = this.answers$
              .pipe(filter(({ codes }) => codes.includes(code)), take(1), map(({ found }) => found.get(code)))
              .subscribe(seen);
            this.asked.next(code);
            return waiting;
          }),
      ),
    );
  }

  private load(codes: string[]): Observable<Answer> {
    const url = this.endpoints.buildUrl('groczyDetails', { queryParams: { codes: codes.join() } });
    return this.http.get<{ products?: ProductDetails[] }>(url).pipe(
      map(({ products }) => new Map((products ?? []).map((product) => [product.code, product]))),
      catchError(() => of(new Map())),
    );
  }
}
