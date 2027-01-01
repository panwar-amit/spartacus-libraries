import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { I18nModule, ProductScope, ProductService } from '@spartacus/core';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { BuyAgainTileComponent } from './buy-again-tile.component';
import { BuyAgainService } from './buy-again.service';

const TILES = `
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; margin-block: 16px; }
  h2 { font-size: 1.25rem; margin-block-start: 24px; }
`;

/** The page in the account */
@Component({
  selector: 'groczy-buy-again-page',
  imports: [BuyAgainTileComponent, I18nModule],
  template: `
    @if (products(); as products) {
      @if (products.length) {
        <p>{{ 'groczyBuyAgain.intro' | cxTranslate }}</p>
        <div class="tiles">
          @for (product of products; track product.code) {
            <groczy-buy-again-tile [code]="product.code" />
          }
        </div>
      } @else {
        <p>{{ 'groczyBuyAgain.none' | cxTranslate }}</p>
      }
    } @else if (products() === null) {
      <p role="status">{{ 'groczyBuyAgain.error' | cxTranslate }}</p>
    }
  `,
  styles: TILES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuyAgainPageComponent {
  /** Null after an error, undefined while it loads */
  protected readonly products = toSignal(inject(BuyAgainService).products().pipe(catchError(() => of(null))));
}

/** Below the cart: the usual things that are not in it yet. What is sold out is no reminder. */
@Component({
  selector: 'groczy-buy-again-in-cart',
  imports: [BuyAgainTileComponent, I18nModule],
  template: `
    @if (missing().length) {
      <section aria-labelledby="groczy-buy-again-title">
        <h2 id="groczy-buy-again-title">{{ 'groczyBuyAgain.forgotten' | cxTranslate }}</h2>
        <div class="tiles">
          @for (product of missing(); track product.code) {
            <groczy-buy-again-tile [code]="product.code" />
          }
        </div>
      </section>
    }
  `,
  styles: TILES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuyAgainInCartComponent {
  private static readonly MOST = 6;
  private readonly shop = inject(ProductService);
  private readonly products = toSignal(inject(BuyAgainService).products().pipe(catchError(() => of([]))), { initialValue: [] });
  private readonly entries = toSignal(inject(ActiveCartFacade).getEntries(), { initialValue: [] });
  /** A few more than are shown, for those that are sold out */
  private readonly candidates = computed(() => {
    const inCart = new Set(this.entries().map((entry) => entry.product?.code));
    return this.products()
      .filter(({ code }) => !inCart.has(code))
      .map(({ code }) => code)
      .slice(0, 2 * BuyAgainInCartComponent.MOST);
  });
  protected readonly missing = toSignal(
    toObservable(this.candidates).pipe(
      switchMap((codes) => (codes.length ? combineLatest(codes.map((code) => this.shop.get(code, ProductScope.STOCK).pipe(map((product) => ({ code, product }))))) : of([]))),
      map((all) => all.filter(({ product }) => product && product.stock?.stockLevelStatus !== 'outOfStock').slice(0, BuyAgainInCartComponent.MOST)),
    ),
    { initialValue: [] },
  );
}
