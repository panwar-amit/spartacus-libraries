import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { I18nModule, Product, ProductScope, ProductService, UrlModule } from '@spartacus/core';
import { MediaModule } from '@spartacus/storefront';
import { switchMap } from 'rxjs';
import { AssistantProduct } from './shopping-assistant.model';
import { ShoppingAssistantService } from './shopping-assistant.service';

/** A product as a card. Everything on it comes live from the shop, in the customer's language and currency. */
@Component({
  selector: 'shopping-assistant-product',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, I18nModule, MediaModule, RouterLink, UrlModule],
  template: `
    @if (found$ | async; as p) {
      <a class="picture" [routerLink]="{ cxRoute: 'product', params: p } | cxUrl" tabindex="-1" aria-hidden="true">
        <cx-media [container]="$any(p.images?.['PRIMARY'])" format="thumbnail" alt="" />
      </a>
      <div class="facts">
        <a class="name" [routerLink]="{ cxRoute: 'product', params: p } | cxUrl">{{ plain(p.name) }}</a>
        <span class="price">{{ p.price?.formattedValue }}</span>
        @if (soldOut(p)) {
          <span class="hint">{{ 'shoppingAssistant.outOfStock' | cxTranslate }}</span>
        } @else if (p.purchasable === false) {
          <span class="hint">{{ 'shoppingAssistant.chooseOnPage' | cxTranslate }}</span>
        } @else {
          <button
            type="button"
            class="btn btn-sm btn-primary"
            [disabled]="adding()"
            [attr.aria-label]="'shoppingAssistant.addNamed' | cxTranslate: { name: plain(p.name) }"
            (click)="add()"
          >
            {{ 'shoppingAssistant.add' | cxTranslate }}
          </button>
        }
        @if (failed()) {
          <span class="hint" role="alert">{{ 'shoppingAssistant.addFailed' | cxTranslate }}</span>
        }
      </div>
    } @else {
      <div class="facts">{{ product().name }}</div>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 0.75rem;
      padding: 0.5rem;
      border: 1px solid var(--cx-color-light, #d3d6db);
      border-radius: 0.5rem;
    }
    .picture {
      flex: 0 0 4rem;
    }
    .facts {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.2rem;
      align-items: flex-start;
      min-width: 0;
      font-size: 0.875rem;
    }
    .name {
      overflow-wrap: anywhere;
    }
    .price {
      font-weight: 600;
    }
    .btn {
      min-height: 0;
      padding: 0.3rem 0.8rem;
      font-size: 0.8125rem;
    }
    .hint {
      color: var(--cx-color-secondary, #556b82);
    }
  `,
})
export class AssistantProductComponent {
  private readonly products = inject(ProductService);
  private readonly assistant = inject(ShoppingAssistantService);

  readonly product = input.required<AssistantProduct>();
  protected readonly adding = signal(false);
  protected readonly failed = signal(false);

  private readonly sku = computed(() => this.product().sku);
  protected readonly found$ = toObservable(this.sku).pipe(
    switchMap((sku) => this.products.get(sku, [ProductScope.LIST, ProductScope.PRICE, ProductScope.STOCK])),
  );

  protected async add(): Promise<void> {
    this.adding.set(true);
    this.failed.set(!(await this.assistant.add(this.product())));
    this.adding.set(false);
  }

  protected soldOut(p: Product): boolean {
    return p.stock?.stockLevelStatus === 'outOfStock';
  }

  /** Names from a search can hold marks for the words that were found. */
  protected plain(name?: string): string {
    return (name ?? '').replace(/<[^>]*>/g, '');
  }
}
