# Groczy Buy Again

What a customer has bought before, in English and Hindi:

- The page "Buy again" in the account: the usual products first, with the prices of today
- Below the cart: up to six usual products that are not in it yet
- On the page of an order: a button that puts all of it into the cart again

Guests see nothing of it. A product that is sold out is shown as such.

## What you need

- Composable storefront 221121.21, Angular 21
- The easy extension [groczybuyagain](https://github.com/panwar-amit/easy-grocery/blob/main/groczybuyagain/README.md) in SAP Commerce
- For the page, a content page with the component `GroczyBuyAgainComponent`. The extension [groczybuyagainpage](https://github.com/panwar-amit/easy-grocery/blob/main/groczybuyagainpage/README.md) brings it
- For the button on an order, a component of the type `AccountOrderDetailsActionsComponent`, as in SAP's sample data

## Install

```bash
npm install @amitpanwar/groczy-buy-again-sap
```

```ts
import { BuyAgainModule } from '@amitpanwar/groczy-buy-again-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, BuyAgainModule],
})
export class AppModule {}
```

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
