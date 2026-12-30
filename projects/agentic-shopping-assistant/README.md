# Agentic shopping assistant for SAP Commerce

A shopping assistant for SAP Commerce composable storefront (Spartacus). Customers write or speak to it. It finds and compares products, fills the cart, uses a voucher code, opens pages and looks up orders. **It never orders or pays**: the customer does that in the shop's normal checkout.

- An icon on every page. The chat is loaded only when a customer opens it.
- Asks and answers by voice, with the most natural female voice the browser has for the language and region of the page.
- English, German and Hindi texts. It answers in the customer's language.
- No key, no model and no server address in the storefront.

```
this library  ->  SAP Commerce (OCC, easy extension)  ->  agentic commerce server  ->  language model
```

## What you need

| | |
|---|---|
| Storefront | Composable storefront 221121.21, Angular 21 |
| SAP Commerce | The easy extension [agenticshoppingassistant](https://github.com/panwar-amit/intelligent-easy-extensions/tree/main/agenticshoppingassistant). **Without it the storefront shows no assistant** |
| Agentic commerce server | Runs the assistant. Only SAP Commerce talks to it |

## Install

```bash
npm install agentic-shopping-assistant-sap
```

Import the module after `SpartacusModule`. That is all:

```ts
import { ShoppingAssistantModule } from 'agentic-shopping-assistant-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, ShoppingAssistantModule],
})
export class AppModule {}
```

When a page opens, the library asks SAP Commerce for the assistant of the base site. The icon appears only if there is one.

## Settings

All are optional.

```ts
import { ShoppingAssistantConfig } from 'agentic-shopping-assistant-sap';

provideConfig(<ShoppingAssistantConfig>{
  shoppingAssistant: {
    locales: { 'apparel-uk-spa': { en: 'en-GB' } }, // the region of the voice. Without it, English is American
    spoken: { 'india-spa': ['en', 'hi'] }, // customers speak both, whatever the language of the page
  },
});
```

- **Name:** set it when you install the easy extension in SAP Commerce. The library shows the name that SAP Commerce gives.
- **Texts:** they are normal Spartacus translations in the chunk `shoppingAssistant`. Give other texts or languages with `I18nConfig`. `assistantTranslations` has the originals.
- **Colours:** the chat uses the theme of the storefront, for example `--cx-color-primary`. The button and the header run from it into `--shopping-assistant-second-color`, which is violet if you say nothing.
- **Addresses:** the OCC endpoints are `shoppingAssistant`, `shoppingAssistantMessages`, `assistantOrders` and `assistantOrder`. Change them with `OccConfig` if you must.

## Voice

The microphone and reading aloud use what the browser has, and appear only there. **Some browsers send the voice, and the text to read, to their maker**. The chat says so. The microphone needs HTTPS or `localhost`. If your storefront sends a `Permissions-Policy`, it must allow `microphone=(self)`.

A browser has to know the language before it listens. It takes the language of the page. If your customers speak several languages, name them in `spoken`: then a small button above the microphone changes the language, and an answer is read by a voice for its own letters, for example Hindi on an English page. Without `spoken`, there is no button and all is read in the language of the page.

## Privacy

- The assistant gets what the customer writes, the product or search on the page, and what the storefront did for it, for example the contents of the cart or an order the customer asks about. It does not get the customer's token or cookies.
- The chat is kept in the browser tab, and deleted when the customer signs out.
- Name the provider of the language model in your privacy notice.

## Work on it

The sources are in [spartacus-libraries](https://github.com/panwar-amit/spartacus-libraries), with guides to [develop](https://github.com/panwar-amit/spartacus-libraries/blob/main/docs/develop.md) and to [publish](https://github.com/panwar-amit/spartacus-libraries/blob/main/docs/publishing.md) it.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
