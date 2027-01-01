# Groczy Details

Shows what grocery shoppers look for, in English and Hindi:

- In lists: the green or brown mark of Indian food law, and the price per kilo, litre, metre or piece
- On the page of a product: the same, and allergens and how long it keeps after the delivery

If nobody has entered the allergens of a food, it says so. It never shows "none" for something that is not known.

## What you need

- Composable storefront 221121.21, Angular 21
- The easy extension [groczydetails](https://github.com/panwar-amit/easy-grocery/blob/main/groczydetails/README.md) in SAP Commerce. Without it nothing is shown.

## Install

```bash
npm install @amitpanwar/groczy-details-sap
```

```ts
import { DetailsModule } from '@amitpanwar/groczy-details-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, DetailsModule],
})
export class AppModule {}
```

A list with 20 products makes one request for all of them.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
