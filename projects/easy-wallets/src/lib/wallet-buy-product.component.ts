import { ChangeDetectionStrategy, Component, computed, ElementRef, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Product, TranslatePipe, UrlPipe } from '@spartacus/core';
import { CurrentProductService } from '@spartacus/storefront';
import { minor } from './minor';
import { WalletButtonsComponent } from './wallet-buttons.component';
import { WalletExpress } from './wallet-express';
import { CartAddress } from './wallets.model';

/** "Buy with" for the product on the page, below "Add to cart". What is in the cart stays there. */
@Component({
  selector: 'easy-wallet-buy-product',
  imports: [RouterLink, TranslatePipe, UrlPipe, WalletButtonsComponent],
  templateUrl: './wallet-express.component.html',
  styleUrl: './wallets.css',
  styles: ':host { padding: 0 20px; }', // as Spartacus' button "Add to cart"
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletBuyProductComponent extends WalletExpress {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly product = toSignal(inject(CurrentProductService).getProduct());
  readonly currency = computed(() => this.product()?.price?.currencyIso ?? '');
  readonly amount = computed(() => {
    // SAP's library for configurable products adds this property. Such a product needs its own page first.
    const product: (Product & { configurable?: boolean }) | null | undefined = this.product();
    const ready = product?.purchasable !== false && !product?.configurable && product?.stock?.stockLevelStatus !== 'outOfStock';
    return ready ? minor(product?.price?.value, this.currency()) : 0;
  });

  protected async cartToBuy(): Promise<CartAddress> {
    return this.client.cartOf(await this.service.user(), this.product()?.code as string, this.quantity());
  }

  protected firstAmount(): number {
    return this.amount() * this.quantity();
  }

  protected override abandoned(cart: CartAddress): void {
    this.client.forget(cart);
  }

  /** What the customer typed next to "Add to cart". Spartacus tells it nobody, so it is read from the page. */
  private quantity(): number {
    const field = this.host.nativeElement.ownerDocument.querySelector<HTMLInputElement>('cx-add-to-cart cx-item-counter input');
    return Math.max(1, Math.floor(Number(field?.value)) || 1);
  }
}
