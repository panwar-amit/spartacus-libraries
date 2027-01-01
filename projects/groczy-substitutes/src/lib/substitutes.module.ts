import { NgModule } from '@angular/core';
import { CartOutlets } from '@spartacus/cart/base/root';
import { I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, ProductDetailOutlets, provideOutlet } from '@spartacus/storefront';
import { SubstitutesOfEntryComponent, SubstitutesOfProductComponent } from './substitutes.component';
import { substitutesTranslationChunks, substitutesTranslations } from './substitutes.translations';

/** The only import a shop needs: substitutes on the page of a sold out product, and in the cart. */
@NgModule({
  providers: [
    provideOutlet({ id: ProductDetailOutlets.PRICE, position: OutletPosition.AFTER, component: SubstitutesOfProductComponent }),
    provideOutlet({ id: CartOutlets.ITEM_DETAILS, position: OutletPosition.AFTER, component: SubstitutesOfEntryComponent }),
    provideConfig(<OccConfig>{ backend: { occ: { endpoints: { groczySubstitutes: 'easy/substitutes' } } } }),
    provideConfig(<I18nConfig>{ i18n: { resources: substitutesTranslations, chunks: substitutesTranslationChunks } }),
  ],
})
export class SubstitutesModule {}
