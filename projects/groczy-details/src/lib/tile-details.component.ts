import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '@spartacus/core';
import { ProductListItemContext } from '@spartacus/storefront';
import { distinctUntilChanged, filter, map, switchMap } from 'rxjs';
import { DetailsService } from './details.service';
import { DietMarkComponent } from './diet-mark.component';
import { UnitPricePipe } from './unit-price.pipe';

/** Below the price of a product in a list: only what helps to compare */
@Component({
  selector: 'groczy-tile-details',
  imports: [AsyncPipe, DietMarkComponent, UnitPricePipe],
  template: `
    @if (details$ | async; as details) {
      <groczy-diet-mark [diet]="details.diet" />
      @if (details.unitPrice; as price) {
        <span>{{ price | groczyUnitPrice: (language$ | async) }}</span>
      }
    }
  `,
  // The place is kept free, so that the list does not jump when the answer comes
  styles: `
    :host { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 1.5rem; margin-block: 4px 10px; font-size: 0.875rem; color: var(--cx-color-secondary, #556b82); }
    :host-context(cx-product-list-item) { justify-content: flex-start; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TileDetailsComponent {
  private readonly service = inject(DetailsService);
  protected readonly language$ = inject(LanguageService).getActive();
  protected readonly details$ = inject(ProductListItemContext).product$.pipe(
    map((product) => product?.code),
    filter((code): code is string => !!code),
    distinctUntilChanged(),
    switchMap((code) => this.service.details(code)),
  );
}
