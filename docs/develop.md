# Develop

## What you need

- Node.js 22 and Google Chrome.
- Access to SAP's npm registry for the `@spartacus` packages. Your storefront has it already.

SAP's registry needs a sign-in, which stands in a file `.npmrc`. Copy the one of your storefront into this folder, or follow [SAP's guide](https://help.sap.com/docs/SAP_COMMERCE_COMPOSABLE_STOREFRONT). **Never commit it: it holds a token.** Git ignores it here.

```bash
npm install
```

## Where things are

| Place | Holds |
|---|---|
| `projects/<library>/` | One library: sources, tests, `README.md` and `package.json` |
| `projects/<library>/src/index.ts` | What a shop may use. Everything else is private |
| `package.json` | The versions of Angular and Spartacus that all libraries are built and tested with |
| `angular.json` | The tests of each library |
| `tools/` | The commands `new`, `test`, `build` and `pack` |
| `dist/` | What the commands build. Never change it by hand, and never commit it |

## Commands

Without a name, a command works on all libraries. With names, only on those.

| Command | Does |
|---|---|
| `npm test -- my-library` | Runs the tests in Chrome |
| `npm run build -- my-library` | Builds the package into `dist/my-library/` |
| `npm run pack -- my-library` | Builds it, and makes the package file in `dist/` |

## Try a library in a storefront

Make the package file and install that. **`npm link` does not work**, because Angular would be loaded twice.

```bash
npm run pack -- my-library
cd /path/to/storefront
npm install /path/to/spartacus-libraries/dist/my-library-0.1.0.tgz
```

A library that uses another one of this repository needs the package files of both in the same command, for example `amitpanwar-easy-wallets-sap-1.0.0.tgz` and `amitpanwar-easy-google-pay-sap-1.0.0.tgz`.

After a change, do the same again. If the storefront still shows the old one, delete its folder `.angular/cache` and start it again.

## Rules for the code

- **Styles are plain CSS.** The build does not know SCSS. Use the theme of the storefront, for example `var(--cx-color-primary)`.
- **Angular and Spartacus are `peerDependencies`**, never `dependencies`. Otherwise a shop gets them twice, and services are not found.
- **Import only from the start of a package**, such as `@spartacus/core`, never from a folder inside it.
- **Texts are Spartacus translations**, so that a shop can change them.
- **The page may be made on a server.** Use `window`, `document` and storage only in the browser. Spartacus has `WindowRef` for it.
- **Load big parts late**, with `@defer` or `import()`. The build keeps them in files of their own.
- **No key, token or password.** Everybody can read what a browser loads. Keep them in SAP Commerce.

## A new version of Spartacus or Angular

1. Change the versions in `package.json`, all `@spartacus` packages to the same one.
2. Change `peerDependencies` in the `package.json` of each library.
3. Run `npm install`, `npm test` and `npm run build`, and try each library in a storefront.
4. Correct the versions in the README files, and [publish](publishing.md) a new major version if older storefronts can no longer use the library.
