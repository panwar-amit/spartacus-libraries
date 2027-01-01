# Groczy GST

Shows customers the GST in their prices, in English and Hindi: for each rate the value before tax and the tax, and how it is split into CGST and SGST (or UTGST), or IGST. It stands below the summary of the cart, of the checkout and of an order. Until the address is known, the split is left out.

## What you need

- Composable storefront 221121.21, Angular 21
- The easy extension [groczygst](https://github.com/panwar-amit/easy-grocery/blob/main/groczygst/README.md) in SAP Commerce, which calculates it. Without it, or for a site without GST, nothing is shown.

## Install

```bash
npm install @amitpanwar/groczy-gst-sap
```

```ts
import { GstModule } from '@amitpanwar/groczy-gst-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, GstModule],
})
export class AppModule {}
```

To show it in a place of your own, use `<groczy-gst [cart]="cart" />` with a cart or an order.

> It is information for the customer, **not a tax invoice**.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
