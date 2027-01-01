import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nModule, LanguageService, Product } from '@spartacus/core';
import { OutletContextData } from '@spartacus/storefront';
import { combineLatest, distinctUntilChanged, filter, map, switchMap } from 'rxjs';
import { DetailsService } from './details.service';
import { DietMarkComponent } from './diet-mark.component';
import { UnitPricePipe } from './unit-price.pipe';

const ALLERGENS = ['gluten', 'milk', 'egg', 'fish', 'crustacean', 'peanut', 'nuts', 'soy', 'sulphite'];

/** Below the price on the page of a product */
@Component({
  selector: 'groczy-details',
  imports: [AsyncPipe, I18nModule, DietMarkComponent, UnitPricePipe],
  template: `
    @if (view$ | async; as view) {
      @if (view.unitPrice; as price) {
        <p class="unit-price">{{ price | groczyUnitPrice: view.language }}</p>
      }
      <dl>
        @if (view.diet; as diet) {
          <div>
            <dt>{{ 'groczyDetails.dietTitle' | cxTranslate }}</dt>
            <dd><groczy-diet-mark [diet]="diet" aria-hidden="true" /> {{ 'groczyDetails.diet.' + diet | cxTranslate }}</dd>
          </div>
          <div>
            <dt>{{ 'groczyDetails.allergensTitle' | cxTranslate }}</dt>
            <dd>
              @if (!view.allergens) {
                {{ 'groczyDetails.allergensUnknown' | cxTranslate }}
              } @else {
                @for (allergen of view.allergens; track allergen; let last = $last) {
                  <strong>{{ allergen.known ? ('groczyDetails.allergens.' + allergen.code | cxTranslate) : allergen.code }}</strong>{{ last ? '. ' : ', ' }}
                } @empty {
                  {{ 'groczyDetails.allergensNone' | cxTranslate }}
                }
                {{ 'groczyDetails.readLabel' | cxTranslate }}
              }
            </dd>
          </div>
        }
        @if (view.shelfLifeDays) {
          <div>
            <dt>{{ 'groczyDetails.shelfLifeTitle' | cxTranslate }}</dt>
            <dd>{{ (view.shelfLifeDays === 1 ? 'groczyDetails.shelfLifeOne' : 'groczyDetails.shelfLife') | cxTranslate: { days: view.shelfLifeDays } }}</dd>
          </div>
        }
      </dl>
    }
  `,
  styles: `
    :host { display: block; }
    .unit-price { margin: 0 0 8px; color: var(--cx-color-secondary, #556b82); }
    dl { margin: 0 0 16px; }
    dl > div { display: flex; gap: 12px; padding-block: 6px; border-block-end: 1px solid var(--cx-color-light, #e5e7ea); }
    dt { flex: 0 0 8.5rem; font-weight: 600; }
    dd { margin: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailsComponent {
  private readonly service = inject(DetailsService);

  protected readonly view$ = combineLatest([
    inject<OutletContextData<{ product: Product }>>(OutletContextData).context$.pipe(
      map(({ product }) => product?.code),
      filter((code): code is string => !!code),
      distinctUntilChanged(),
      switchMap((code) => this.service.details(code)),
    ),
    inject(LanguageService).getActive(),
  ]).pipe(
    map(
      ([details, language]) =>
        details && { ...details, language, allergens: details.allergens?.map((code) => ({ code, known: ALLERGENS.includes(code) })) },
    ),
  );
}
