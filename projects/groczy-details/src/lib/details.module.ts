import { NgModule } from '@angular/core';
import { I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, ProductDetailOutlets, ProductListOutlets, provideOutlet } from '@spartacus/storefront';
import { DetailsComponent } from './details.component';
import { detailsTranslationChunks, detailsTranslations } from './details.translations';
import { TileDetailsComponent } from './tile-details.component';

/** The only import a shop needs: puts the details below the price, on the page of a product and in lists. */
@NgModule({
  providers: [
    provideOutlet({ id: ProductDetailOutlets.PRICE, position: OutletPosition.AFTER, component: DetailsComponent }),
    provideOutlet({ id: ProductListOutlets.ITEM_DETAILS, position: OutletPosition.AFTER, component: TileDetailsComponent }),
    provideConfig(<OccConfig>{ backend: { occ: { endpoints: { groczyDetails: 'easy/product-details' } } } }),
    provideConfig(<I18nConfig>{ i18n: { resources: detailsTranslations, chunks: detailsTranslationChunks } }),
  ],
})
export class DetailsModule {}
