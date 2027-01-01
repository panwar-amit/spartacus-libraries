import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { I18nModule, ProductScope, ProductService, UrlModule } from '@spartacus/core';
import { MediaModule } from '@spartacus/storefront';
import { map, switchMap } from 'rxjs';

/** One product with its price of today, and a button that puts one more into the cart */
@Component({
  selector: 'groczy-buy-again-tile',
  imports: [I18nModule, MediaModule, RouterLink, UrlModule],
  template: `
    @if (product(); as product) {
      <cx-media [container]="$any(product.images)?.PRIMARY" format="thumbnail" aria-hidden="true" />
      <a [routerLink]="{ cxRoute: 'product', params: product } | cxUrl">{{ product.name }}</a>
      <span>{{ product.price?.formattedValue }}</span>
      <button type="button" class="btn btn-secondary" [disabled]="soldOut()" [attr.aria-label]="('groczyBuyAgain.add' | cxTranslate) + ': ' + product.name" (click)="add()">
        {{ (soldOut() ? 'groczyBuyAgain.soldOut' : 'groczyBuyAgain.add') | cxTranslate }}
      </button>
      <small role="status">{{ inCart() ? ('groczyBuyAgain.inCart' | cxTranslate: { quantity: inCart() }) : '' }}</small>
    }
  `,
  styles: `
    :host { display: grid; grid-template-rows: auto 1fr auto auto auto; justify-items: center; gap: 6px; padding: 12px; border: 1px solid var(--cx-color-medium, #d3d6db); border-radius: 8px; text-align: center; }
    cx-media { width: 96px; min-height: 96px; }
    button { min-height: 44px; }
    small { min-height: 1.25rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuyAgainTileComponent {
  readonly code = input.required<string>();

  private readonly products = inject(ProductService);
  private readonly carts = inject(ActiveCartFacade);
  private readonly code$ = toObservable(this.code);

  protected readonly product = toSignal(this.code$.pipe(switchMap((code) => this.products.get(code, [ProductScope.LIST, ProductScope.STOCK]))));
  protected readonly soldOut = computed(() => this.product()?.stock?.stockLevelStatus === 'outOfStock');
  protected readonly inCart = toSignal(this.code$.pipe(switchMap((code) => this.carts.getLastEntry(code)), map((entry) => entry?.quantity)));

  protected add(): void {
    this.carts.addEntry(this.code(), 1);
  }
}
