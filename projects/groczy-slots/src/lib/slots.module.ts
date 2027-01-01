import { NgModule } from '@angular/core';
import { CartOutlets } from '@spartacus/cart/base/root';
import { CmsConfig, HttpErrorHandler, I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { SlotErrorHandler } from './slot-error.handler';
import { SlotPickerComponent } from './slot-picker.component';
import { SlotOfCartComponent, SlotOfOrderComponent } from './slot-shown.component';
import { SlotGuard } from './slot.guard';
import { slotsTranslationChunks, slotsTranslations } from './slots.translations';

/** The only import a shop needs: the choice in the checkout, and the chosen time on the last page and on each order. */
@NgModule({
  providers: [
    provideOutlet({ id: CartOutlets.DELIVERY_MODE, position: OutletPosition.AFTER, component: SlotPickerComponent }),
    provideOutlet({ id: 'CheckoutReviewShipping', position: OutletPosition.BEFORE, component: SlotOfCartComponent }),
    provideOutlet({ id: CartOutlets.ORDER_SUMMARY, position: OutletPosition.BEFORE, component: SlotOfOrderComponent }),
    { provide: HttpErrorHandler, useExisting: SlotErrorHandler, multi: true },
    provideConfig(<OccConfig>{
      backend: {
        occ: { endpoints: { cartSlots: 'users/${userId}/carts/${id}/easy/delivery-slots', orderSlot: 'users/${userId}/orders/${id}/easy/delivery-slot' } },
      },
    }),
    // The summary is on each page of the checkout and has no guards of its own that this could replace
    provideConfig(<CmsConfig>{ cmsComponents: { CheckoutOrderSummary: { guards: [SlotGuard] } } }),
    provideConfig(<I18nConfig>{ i18n: { resources: slotsTranslations, chunks: slotsTranslationChunks } }),
  ],
})
export class SlotsModule {}
