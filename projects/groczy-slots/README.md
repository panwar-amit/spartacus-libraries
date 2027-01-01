# Groczy Slots

The customer picks a day and a time window for the delivery, in English and Hindi:

- In the checkout, below the kinds of delivery. Times that are fully booked are shown as such
- On the last page of the checkout, and on each order

Nothing is chosen for the customer. Payment and the last page open only after a time is chosen. If others take the last place while somebody is paying, SAP Commerce refuses the order **before** the payment, and the customer comes back to choose another time.

A kind of delivery without windows works as before.

## What you need

- Composable storefront 221121.21, Angular 21
- The easy extension [groczyslots](https://github.com/panwar-amit/easy-grocery/blob/main/groczyslots/README.md) in SAP Commerce, and windows for your delivery modes
- On the last page of the checkout, a component of the type `CheckoutReviewShipping`, as in SAP's sample data. The chosen time stands above it

## Install

```bash
npm install @amitpanwar/groczy-slots-sap
```

```ts
import { SlotsModule } from '@amitpanwar/groczy-slots-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, SlotsModule],
})
export class AppModule {}
```

If your app has its own guards for the component `CheckoutOrderSummary`, add `SlotsModule` before them and keep its guard in your list: Spartacus replaces the list, it does not join two.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
