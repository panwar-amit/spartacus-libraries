# Groczy Substitutes

If a product is sold out, the customer sees up to three similar ones, in English and Hindi:

- On its page, below the price, with a button that adds one
- In the cart, if a product was sold out after it was put there, with a button that replaces it

Nothing is replaced without the customer. The sold out product leaves the cart only after the other one is in it. A substitute with an allergen that the product did not have says so before the customer chooses it.

For products that are in stock, the library asks nothing.

## What you need

- Composable storefront 221121.21, Angular 21
- The easy extension [groczysubstitutes](https://github.com/panwar-amit/easy-grocery/blob/main/groczysubstitutes/README.md) in SAP Commerce, and pairs of products

## Install

```bash
npm install @amitpanwar/groczy-substitutes-sap
```

```ts
import { SubstitutesModule } from '@amitpanwar/groczy-substitutes-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, SubstitutesModule],
})
export class AppModule {}
```

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
