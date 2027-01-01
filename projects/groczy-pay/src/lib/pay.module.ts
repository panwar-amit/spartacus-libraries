import { NgModule, inject, provideAppInitializer } from '@angular/core';
import { HttpErrorHandler, I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { PayErrorHandler } from './pay-error.handler';
import { PayComponent } from './pay.component';
import { payTranslationChunks, payTranslations } from './pay.translations';
import { PayWatch } from './pay.watch';

/** The only import a shop needs: the ways to pay above the form for cards, and the answer to a payment after the page was loaded again. */
@NgModule({
  providers: [
    provideOutlet({ id: 'CheckoutPaymentDetails', position: OutletPosition.BEFORE, component: PayComponent }),
    { provide: HttpErrorHandler, useExisting: PayErrorHandler, multi: true },
    provideConfig(<OccConfig>{
      backend: { occ: { endpoints: { groczyPay: 'easy/pay', groczyPayStart: 'users/${userId}/carts/${id}/easy/pay', groczyPayResult: 'easy/pay/result' } } },
    }),
    provideConfig(<I18nConfig>{ i18n: { resources: payTranslations, chunks: payTranslationChunks } }),
    provideAppInitializer(() => {
      const watch = inject(PayWatch);
      setTimeout(() => watch.resume()); // the addresses of the shop are known only after the start
    }),
  ],
})
export class PayModule {}
