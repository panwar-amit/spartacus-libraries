import { NgModule } from '@angular/core';
import { AuthGuard, CmsConfig, I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { BuyAgainInCartComponent, BuyAgainPageComponent } from './buy-again.component';
import { buyAgainTranslationChunks, buyAgainTranslations } from './buy-again.translations';
import { OrderAgainComponent } from './order-again.component';

/** The only import a shop needs: the page in the account, the reminder below the cart, and the button on each order. */
@NgModule({
  providers: [
    // The names of the components that SAP Commerce puts on the pages of the cart and of an order
    provideOutlet({ id: 'CartComponent', position: OutletPosition.AFTER, component: BuyAgainInCartComponent }),
    provideOutlet({ id: 'AccountOrderDetailsActionsComponent', position: OutletPosition.AFTER, component: OrderAgainComponent }),
    provideConfig(<CmsConfig>{ cmsComponents: { GroczyBuyAgainComponent: { component: BuyAgainPageComponent, guards: [AuthGuard] } } }),
    provideConfig(<OccConfig>{ backend: { occ: { endpoints: { groczyBuyAgain: 'users/${userId}/easy/buy-again' } } } }),
    provideConfig(<I18nConfig>{ i18n: { resources: buyAgainTranslations, chunks: buyAgainTranslationChunks } }),
  ],
})
export class BuyAgainModule {}
