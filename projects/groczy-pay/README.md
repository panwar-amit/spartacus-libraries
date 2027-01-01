# Groczy Pay

Paytm and Google Pay on the payment page of SAP Commerce composable storefront (Spartacus). Google Pay here is the one of India: it pays over UPI, straight from a bank account, and not with a card.

It needs the easy extension [groczypay](https://github.com/panwar-amit/easy-grocery/tree/main/groczypay) in SAP Commerce, and one for each way to pay: [groczypaytm](https://github.com/panwar-amit/easy-grocery/tree/main/groczypaytm), [groczygooglepay](https://github.com/panwar-amit/easy-grocery/tree/main/groczygooglepay).

## Install

Composable storefront 221121.21, Angular 21.

```bash
npm install @amitpanwar/groczy-pay-sap
```

```ts
import { PayModule } from '@amitpanwar/groczy-pay-sap';

@NgModule({ imports: [/* ... */ SpartacusModule, PayModule] })
export class AppModule {}
```

There is nothing to configure: the shop says which ways to pay it has. If the shop has no form for cards, the form of Spartacus is hidden.

## What the customer sees

- The ways to pay are above the form for cards, with the terms and conditions. Paying here also places the order, so the page for the review is not needed.
- **Google Pay** opens the app on an Android phone or an iPhone. On a computer it shows a QR code to scan.
- **Paytm** opens Paytm's window over the page.
- The page then asks the shop until the payment is clear, and shows the order. The browser never decides if something is paid.
- If the page is loaded again in the meantime, it goes on asking. If it is closed, the shop places the order without it.

The texts are in English and Hindi. Others can be set under `groczyPay`.

## Content-Security-Policy

Paytm's window needs its server (`https://securestage.paytmpayments.com` for tests, `https://secure.paytmpayments.com` for real payments) in `script-src`, `connect-src`, `frame-src`, `style-src` and `img-src`. The QR code needs `data:` in `img-src`. The library itself uses no other server. Which more addresses Paytm's window uses, Paytm does not document: try it with your account.

## Not proven yet

It was tried with a pretended Paytm. Not yet tried: Paytm's real window, and the apps on real phones. Links to an app do not work inside the browsers of some other apps, such as the one of Instagram.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
