import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CartItemContext, OrderEntry } from '@spartacus/cart/base/root';
import { I18nModule, Product } from '@spartacus/core';
import { OutletContextData } from '@spartacus/storefront';
import { Observable, combineLatest, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { SubstituteRowComponent } from './substitute-row.component';
import { Substitute, SubstitutesService } from './substitutes.service';

const STYLES = `
  section { margin-block: 12px; padding: 8px 16px; border: 1px solid var(--cx-color-medium, #d3d6db); border-radius: 8px; }
  h3 { margin: 4px 0; font-size: 1rem; }
`;

/** Asks only for a product that is sold out, so that all other pages need no request */
function substitutesOf(product$: Observable<Product | undefined>, service: SubstitutesService): Observable<Substitute[]> {
  return product$.pipe(
    map((product) => (product?.stock?.stockLevelStatus === 'outOfStock' ? product.code : undefined)),
    distinctUntilChanged(),
    switchMap((code) => (code ? service.of(code) : of([]))),
  );
}

/** On the page of a product, below the price */
@Component({
  selector: 'groczy-substitutes-of-product',
  imports: [I18nModule, SubstituteRowComponent],
  template: `
    @if (substitutes().length) {
      <section aria-labelledby="groczy-substitutes-title">
        <h3 id="groczy-substitutes-title">{{ 'groczySubstitutes.title' | cxTranslate }}</h3>
        @for (one of substitutes(); track one.code) {
          <groczy-substitute-row [substitute]="one" (chosen)="service.add(one)" />
        }
      </section>
    }
  `,
  styles: STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubstitutesOfProductComponent {
  protected readonly service = inject(SubstitutesService);
  protected readonly substitutes = toSignal(
    substitutesOf(inject<OutletContextData<{ product?: Product }>>(OutletContextData).context$.pipe(map(({ product }) => product)), this.service),
    { initialValue: [] },
  );
}

/** In the cart, below a product that was sold out in the meantime */
@Component({
  selector: 'groczy-substitutes-of-entry',
  imports: [I18nModule, SubstituteRowComponent],
  template: `
    @if (entry() && substitutes().length) {
      <section [attr.aria-label]="'groczySubstitutes.title' | cxTranslate">
        <h3>{{ 'groczySubstitutes.title' | cxTranslate }}</h3>
        @for (one of substitutes(); track one.code) {
          <groczy-substitute-row [substitute]="one" [wanted]="entry()?.quantity ?? 1" [replaces]="true" [busy]="busy()" (chosen)="replace(one, $event)" />
        }
      </section>
    }
  `,
  styles: STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubstitutesOfEntryComponent {
  private readonly service = inject(SubstitutesService);
  private readonly context = inject(CartItemContext);
  /** Undefined where the cart cannot be changed, such as in an order */
  private readonly entry$: Observable<OrderEntry | undefined> = combineLatest([this.context.item$, this.context.readonly$]).pipe(
    map(([item, readonly]) => (readonly ? undefined : item)),
  );
  protected readonly entry = toSignal(this.entry$);
  protected readonly substitutes = toSignal(substitutesOf(this.entry$.pipe(map((entry) => entry?.product)), this.service), { initialValue: [] });
  protected readonly busy = signal(false);

  protected replace(substitute: Substitute, name: string): void {
    this.busy.set(true);
    this.service.replace(this.entry() as OrderEntry, substitute, name, () => this.busy.set(false));
  }
}
