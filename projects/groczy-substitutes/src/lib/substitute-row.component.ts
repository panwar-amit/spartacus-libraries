import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { I18nModule, ProductScope, ProductService, UrlModule } from '@spartacus/core';
import { MediaModule } from '@spartacus/storefront';
import { switchMap } from 'rxjs';
import { Substitute, SubstitutesService } from './substitutes.service';

const ALLERGENS = ['gluten', 'milk', 'egg', 'fish', 'crustacean', 'peanut', 'nuts', 'soy', 'sulphite'];

/** One substitute with its picture, price, a warning about new allergens, and the button */
@Component({
  selector: 'groczy-substitute-row',
  imports: [AsyncPipe, I18nModule, MediaModule, RouterLink, UrlModule],
  template: `
    @if (product(); as product) {
      <cx-media [container]="$any(product.images)?.PRIMARY" format="cartIcon" aria-hidden="true" />
      <div class="text">
        <a [routerLink]="{ cxRoute: 'product', params: product } | cxUrl">{{ product.name }}</a>
        <span>{{ packs() > 1 ? packs() + ' × ' : '' }}{{ product.price?.formattedValue }}</span>
        @if (allergens().length) {
          <strong>
            {{ 'groczySubstitutes.contains' | cxTranslate }}
            @for (allergen of allergens(); track allergen.code; let last = $last) {
              {{ allergen.known ? ('groczySubstitutes.allergens.' + allergen.code | cxTranslate) : allergen.code }}{{ last ? '' : ', ' }}
            }
          </strong>
        } @else if (substitute().allergensUnknown) {
          <strong>{{ 'groczySubstitutes.allergensUnknown' | cxTranslate }}</strong>
        }
        @if (!replaces() && (inCart$ | async); as quantity) {
          <span role="status">{{ 'groczySubstitutes.inCart' | cxTranslate: { quantity } }}</span>
        }
      </div>
      <button type="button" class="btn btn-secondary" [disabled]="busy()" [attr.aria-label]="(label() | cxTranslate) + ': ' + product.name" (click)="chosen.emit(product.name ?? substitute().code)">
        {{ label() | cxTranslate }}
      </button>
    }
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 12px; padding-block: 8px; }
    cx-media { flex: 0 0 48px; }
    .text { flex: 1 1 auto; display: grid; gap: 2px; min-width: 0; text-align: start; }
    button { flex: 0 0 auto; width: auto; min-height: 44px; }
    strong { font-size: 0.875rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubstituteRowComponent {
  readonly substitute = input.required<Substitute>();
  /** How many of the sold out product the customer wants */
  readonly wanted = input(1);
  readonly replaces = input(false);
  readonly busy = input(false);
  /** With the name of the product */
  readonly chosen = output<string>();

  private readonly products = inject(ProductService);
  private readonly service = inject(SubstitutesService);

  protected readonly packs = computed(() => this.substitute().quantity * this.wanted());
  protected readonly label = computed(() => (this.replaces() ? 'groczySubstitutes.replace' : 'groczySubstitutes.add'));
  protected readonly allergens = computed(() => (this.substitute().newAllergens ?? []).map((code) => ({ code, known: ALLERGENS.includes(code) })));
  protected readonly product = toSignal(toObservable(this.substitute).pipe(switchMap(({ code }) => this.products.get(code, ProductScope.LIST))));
  protected readonly inCart$ = toObservable(this.substitute).pipe(switchMap(({ code }) => this.service.quantity(code)));
}
