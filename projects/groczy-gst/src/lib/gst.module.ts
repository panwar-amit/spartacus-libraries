import { NgModule } from '@angular/core';
import { CartOutlets } from '@spartacus/cart/base/root';
import { I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { GstCartComponent, GstSummaryComponent } from './gst-places.component';
import { gstTranslationChunks, gstTranslations } from './gst.translations';

/** The only import a shop needs: puts the statement under the totals of the cart, the checkout and each order. */
@NgModule({
  providers: [
    provideOutlet({ id: CartOutlets.ORDER_SUMMARY, position: OutletPosition.AFTER, component: GstSummaryComponent }),
    provideOutlet({ id: 'CartTotalsComponent', position: OutletPosition.AFTER, component: GstCartComponent }),
    provideConfig(<OccConfig>{
      backend: {
        occ: { endpoints: { cartGst: 'users/${userId}/carts/${id}/easy/gst', orderGst: 'users/${userId}/orders/${id}/easy/gst' } },
      },
    }),
    provideConfig(<I18nConfig>{ i18n: { resources: gstTranslations, chunks: gstTranslationChunks } }),
  ],
})
export class GstModule {}
