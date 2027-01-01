# Spartacus libraries

Libraries for SAP Commerce composable storefront (Spartacus). Each one is a package of its own on npm, with its own version.

| Library | Name on npm | What a shop gets |
|---|---|---|
| [agentic-shopping-assistant](projects/agentic-shopping-assistant/README.md) | `@amitpanwar/agentic-shopping-assistant-sap` | A shopping assistant that finds products, fills the cart and leads to the checkout, by text or voice |
| [easy-google-pay](projects/easy-google-pay/README.md) | `@amitpanwar/easy-google-pay-sap` | Google Pay on the payment page, and "Buy with Google Pay" |
| [easy-apple-pay](projects/easy-apple-pay/README.md) | `@amitpanwar/easy-apple-pay-sap` | Apple Pay on the payment page, and "Buy with Apple Pay" |
| [easy-google-login](projects/easy-google-login/README.md) | `@amitpanwar/easy-google-login-sap` | Sign in with Google |
| [easy-apple-login](projects/easy-apple-login/README.md) | `@amitpanwar/easy-apple-login-sap` | Sign in with Apple |
| [groczy-theme](projects/groczy-theme/README.md) | `@amitpanwar/groczy-theme-sap` | The look of the grocery store Groczy |
| [groczy-banners](projects/groczy-banners/README.md) | `@amitpanwar/groczy-banners-sap` | Tiles and promotion banners with a real headline, for each screen |
| [groczy-gst](projects/groczy-gst/README.md) | `@amitpanwar/groczy-gst-sap` | The Indian GST in cart, checkout and order |
| [groczy-details](projects/groczy-details/README.md) | `@amitpanwar/groczy-details-sap` | Price per kilo, vegetarian mark, allergens and shelf life |
| [groczy-slots](projects/groczy-slots/README.md) | `@amitpanwar/groczy-slots-sap` | Choosing a day and a time window for the delivery |
| [groczy-substitutes](projects/groczy-substitutes/README.md) | `@amitpanwar/groczy-substitutes-sap` | Something similar for a product that is sold out |
| [groczy-buy-again](projects/groczy-buy-again/README.md) | `@amitpanwar/groczy-buy-again-sap` | What a customer has bought before, to buy it again |
| [groczy-pay](projects/groczy-pay/README.md) | `@amitpanwar/groczy-pay-sap` | Paytm and Google Pay (UPI) on the payment page, for India |

Two more hold what others share, and nobody installs them directly: [easy-wallets](projects/easy-wallets/README.md) and [easy-logins](projects/easy-logins/README.md).

Each library but the theme works with an easy extension in SAP Commerce. Its README says which one. Those for [Groczy](https://github.com/panwar-amit/easy-grocery) can be used apart from each other.

All are for composable storefront 221121.21 and Angular 21.

## Work on them

| You want to | Read |
|---|---|
| Set up your computer, test, build, try a library in a storefront | [Develop](docs/develop.md) |
| Create one more library | [A new library](docs/new-library.md) |
| Put a library on npm, or a new version of it, with a release | [Publish](docs/publishing.md) |

```bash
npm install
npm test                 # all libraries, needs Chrome
npm run build            # all libraries, into dist/
npm run new -- my-library
```

To work on one library only, add its name: `npm test -- agentic-shopping-assistant`.

## Licence

[Apache 2.0](LICENSE)
