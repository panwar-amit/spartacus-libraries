# Groczy Theme

The look of Groczy, an Indian grocery store: its colours, a start page with tiles and promotions, a dark menu bar. It is one CSS file, on top of the styles of Spartacus.

## What you need

- Composable storefront 221121.21, Angular 21
- Styles of Spartacus in your storefront (`@spartacus/styles`)

## Install

```bash
npm install @amitpanwar/groczy-theme-sap
```

In `angular.json`, as the **last** entry of `styles`:

```json
"node_modules/@amitpanwar/groczy-theme-sap/groczy.css"
```

## Your own colours

The colours are variables at the top of the file. Set them again in your own style file, after this one:

```css
:root { --cx-color-primary: #a63f00; --groczy-brown: #47201a; }
```

Check the contrast: text needs at least 4.5 to 1 against its background.

The start page is laid out for the pages of [groczycontent](https://github.com/panwar-amit/easy-grocery/blob/main/groczycontent/README.md).

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
