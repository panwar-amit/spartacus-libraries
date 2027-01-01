# Google Pay for SAP Commerce

Google Pay for SAP Commerce composable storefront (Spartacus), next to the payment by card.

- **On the payment page:** customers choose a card from Google Pay, and place the order on the review page as always.
- **"Buy with Google Pay"** on the product page and in the cart: address and contact come from the wallet, and approving there places the order. Customers who are not signed in get a guest order.
- Customers without Google Pay see nothing of it.
- English and German texts. No key in the storefront.

## What you need

| | |
|---|---|
| Storefront | Composable storefront 221121.21, Angular 21, on HTTPS |
| SAP Commerce | The easy extension [easygooglepay](https://github.com/panwar-amit/easy-payments/tree/main/easygooglepay). **Without it the storefront shows nothing new** |
| Stripe | An account, with the domains of the storefront [registered](https://dashboard.stripe.com/settings/payment_method_domains) |

Google Pay needs a browser with a Google account that has a card.

## Install

```bash
npm install @amitpanwar/easy-google-pay-sap
```

Import the module after `SpartacusModule`. That is all:

```ts
import { EasyGooglePayModule } from '@amitpanwar/easy-google-pay-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, EasyGooglePayModule],
})
export class AppModule {}
```

[@amitpanwar/easy-apple-pay-sap](https://www.npmjs.com/package/@amitpanwar/easy-apple-pay-sap) can be used next to it.

If your storefront has a Content-Security-Policy, allow Stripe: `script-src https://js.stripe.com`, `frame-src https://js.stripe.com https://hooks.stripe.com`, `connect-src https://api.stripe.com`.

## Settings

- **Which sites, and "Buy with" on or off:** in SAP Commerce, see the [extension](https://github.com/panwar-amit/easy-payments/tree/main/easygooglepay).
- **Texts:** they are normal Spartacus translations in the chunk `easyWallets`. Give other texts or languages with `I18nConfig`.
- **Terms:** the link below "Buy with" goes to the page `termsAndConditions` of the storefront.

## Work on it

The sources are in [spartacus-libraries](https://github.com/panwar-amit/spartacus-libraries), with guides to [develop](https://github.com/panwar-amit/spartacus-libraries/blob/main/docs/develop.md) and to [publish](https://github.com/panwar-amit/spartacus-libraries/blob/main/docs/publishing.md) it.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
