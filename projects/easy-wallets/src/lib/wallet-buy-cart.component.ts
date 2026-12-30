import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { TranslatePipe, UrlPipe } from '@spartacus/core';
import { minor } from './minor';
import { WalletButtonsComponent } from './wallet-buttons.component';
import { WalletExpress } from './wallet-express';
import { CartAddress } from './wallets.model';

/** "Buy with" for the whole cart, below the button to the checkout. */
@Component({
  selector: 'easy-wallet-buy-cart',
  imports: [RouterLink, TranslatePipe, UrlPipe, WalletButtonsComponent],
  templateUrl: './wallet-express.component.html',
  styleUrl: './wallets.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletBuyCartComponent extends WalletExpress {
  private readonly active = toSignal(inject(ActiveCartFacade).getActive());
  private readonly total = computed(() => this.active()?.totalPriceWithTax ?? this.active()?.totalPrice);
  readonly currency = computed(() => this.total()?.currencyIso ?? '');
  readonly amount = computed(() => (this.active()?.entries?.length ? minor(this.total()?.value, this.currency()) : 0));

  protected cartToBuy(): Promise<CartAddress> {
    return this.service.activeCart();
  }

  protected firstAmount(): number {
    return this.amount();
  }
}
