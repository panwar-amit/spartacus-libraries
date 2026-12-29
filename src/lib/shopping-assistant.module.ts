import { NgModule } from '@angular/core';
import { I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { ShoppingAssistantComponent } from './shopping-assistant.component';
import { assistantTranslationChunks, assistantTranslations } from './shopping-assistant.translations';

/** The only import a shop needs: puts the assistant next to the storefront, with its addresses and texts. */
@NgModule({
  providers: [
    provideOutlet({ id: 'cx-storefront', position: OutletPosition.AFTER, component: ShoppingAssistantComponent }),
    provideConfig(<OccConfig>{
      backend: {
        occ: {
          endpoints: {
            shoppingAssistant: 'easy/shopping-assistant',
            shoppingAssistantMessages: 'easy/shopping-assistant/messages',
            assistantOrders:
              'users/${userId}/orders?pageSize=5&sort=byDate&fields=orders(code,placed,status,statusDisplay,total(formattedValue))',
            assistantOrder:
              'users/${userId}/orders/${orderCode}?fields=code,created,status,statusDisplay,totalPriceWithTax(formattedValue),entries(quantity,product(code,name)),consignments(status,statusDisplay,statusDate,trackingID)',
          },
        },
      },
    }),
    provideConfig(<I18nConfig>{ i18n: { resources: assistantTranslations, chunks: assistantTranslationChunks } }),
  ],
})
export class ShoppingAssistantModule {}
