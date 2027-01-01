# Sign in with Apple for SAP Commerce

Puts the button of Apple below the login form of SAP Commerce composable storefront (Spartacus). It works from the login page and from the checkout.

- New customers get an account, with name and e-mail address from Apple.
- Customers who have an account already enter its password once. Then the two are connected.
- The button is Apple's own, drawn by Apple's script. The page loads it only where the login form is.
- English, German and Hindi texts.

## What you need

| | |
|---|---|
| Storefront | Composable storefront 221121.21, Angular 21 |
| SAP Commerce | The easy extension [easyapplelogin](https://github.com/panwar-amit/easy-logins/tree/main/easyapplelogin). It also says how to get the client ID. **Without it the storefront shows no button** |

**It does not work on `localhost`**: Apple wants a public domain with HTTPS.

## Install

```bash
npm install @amitpanwar/easy-apple-login-sap
```

Import the module after `SpartacusModule`. That is all:

```ts
import { EasyAppleLoginModule } from '@amitpanwar/easy-apple-login-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, EasyAppleLoginModule],
})
export class AppModule {}
```

[@amitpanwar/easy-google-login-sap](https://www.npmjs.com/package/@amitpanwar/easy-google-login-sap) can be used next to it.

If your storefront has a Content-Security-Policy, allow Apple: `https://appleid.cdn-apple.com` in `script-src`, and `https://appleid.apple.com` in `connect-src`. The login opens a window, so a `Cross-Origin-Opener-Policy` must be `same-origin-allow-popups`.

## Settings

- **Client ID and sites:** in SAP Commerce, see the [extension](https://github.com/panwar-amit/easy-logins/tree/main/easyapplelogin).
- **Texts:** they are normal Spartacus translations in the chunk `easyLogins`. Give other texts or languages with `I18nConfig`.
- **Addresses:** the OCC endpoints are `easyLogins` and `easyLoginToken`. Change them with `OccConfig` if you must.

## Privacy

A visitor of the login page loads a script from Apple. Name it in your privacy notice.

## Work on it

The sources are in [spartacus-libraries](https://github.com/panwar-amit/spartacus-libraries), with guides to [develop](https://github.com/panwar-amit/spartacus-libraries/blob/main/docs/develop.md) and to [publish](https://github.com/panwar-amit/spartacus-libraries/blob/main/docs/publishing.md) it.

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
