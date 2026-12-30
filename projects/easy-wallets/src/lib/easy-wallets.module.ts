import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { HttpErrorHandler, I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { PlaceOrderInterceptor } from './place-order.interceptor';
import { WalletBuyCartComponent } from './wallet-buy-cart.component';
import { WalletBuyProductComponent } from './wallet-buy-product.component';
import { WalletErrorHandler } from './wallet-messages';
import { WalletPaymentComponent } from './wallet-payment.component';
import { walletTranslationChunks, walletTranslations } from './wallets.translations';

/** What the wallets have in common. A shop does not import this: the module of each wallet does it. */
@NgModule({
  providers: [
    provideOutlet({ id: 'CheckoutPaymentDetails', position: OutletPosition.BEFORE, component: WalletPaymentComponent }),
    provideOutlet({ id: 'CartProceedToCheckoutComponent', position: OutletPosition.AFTER, component: WalletBuyCartComponent }),
    provideOutlet({ id: 'ProductAddToCartComponent', position: OutletPosition.AFTER, component: WalletBuyProductComponent }),
    { provide: HTTP_INTERCEPTORS, useClass: PlaceOrderInterceptor, multi: true },
    { provide: HttpErrorHandler, useExisting: WalletErrorHandler, multi: true },
    provideConfig(<OccConfig>{
      backend: {
        occ: {
          endpoints: {
            easyWallets: 'easy/wallets',
            easyWalletPlaced: 'easy/wallets/placed',
            easyWalletCart: 'users/${userId}/carts/${cartId}/easy/wallets/${step}',
            easyWalletCarts: 'users/${userId}/carts?fields=code,guid',
            easyWalletRemoveCart: 'users/${userId}/carts/${cartId}',
            easyWalletEntries: 'users/${userId}/carts/${cartId}/entries',
          },
        },
      },
    }),
    provideConfig(<I18nConfig>{ i18n: { resources: walletTranslations, chunks: walletTranslationChunks } }),
  ],
})
export class EasyWalletsModule {}
