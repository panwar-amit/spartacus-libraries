# A new library

## 1. Create it

```bash
npm run new -- store-banner
```

This creates `projects/store-banner/` with a component, a module and a test, and adds the library to `angular.json`. Use small letters, digits and hyphens.

The name on npm is the same. If it is taken there, or you want your own scope, give a second name:

```bash
npm run new -- store-banner @my-scope/store-banner
```

See if a name is free with `npm view store-banner`. "404 Not Found" means that nobody has it.

## 2. See that it works

```bash
npm test -- store-banner
npm run build -- store-banner
```

## 3. Write your code

| File | Change |
|---|---|
| `src/lib/store-banner.component.ts` | What the customer sees |
| `src/lib/store-banner.module.ts` | What the shop imports. The new module shows your component wherever the CMS has a component of the type `StoreBannerComponent`. Change this type to yours |
| `src/index.ts` | Export what a shop may use, and nothing else. Whatever is here, you have to keep |
| `src/lib/*.spec.ts` | The tests |
| `package.json` | `description` and `keywords`. Add each `@spartacus` or `@angular` package that you import to `peerDependencies` |
| `README.md` | What it does, what it needs, how to install it, its settings. npm shows this page |

Read the [rules for the code](develop.md#rules-for-the-code) first.

**Settings.** Let a shop change things with Spartacus' configuration. The other libraries show how, for example [shopping-assistant.config.ts](../projects/agentic-shopping-assistant/src/lib/shopping-assistant.config.ts).

**Something from SAP Commerce.** Call it over OCC, and give the address as an OCC endpoint in the module, so that a shop can change it. If OCC does not have it, write an OCC service, for example as an [easy extension](https://github.com/panwar-amit/intelligent-easy-extensions).

## Two libraries that share code

Put the shared part into a library of its own, as `easy-wallets` is for `easy-google-pay` and `easy-apple-pay`:

1. In the `package.json` of the library that uses it, add the npm name of the shared one to `dependencies`, for example `"@amitpanwar/easy-wallets-sap": "^1.0.0"`.
2. In `tsconfig.json` of the repository, add the npm name to `paths`, with its folder in `dist/`.
3. Import it by its npm name, never by a path into its folder.

`npm test` and `npm run build` then build the shared library first. It stays a package of its own, so a shop that installs both libraries gets the shared part once.

## 4. Try it, and list it

Try it [in a storefront](develop.md#try-a-library-in-a-storefront). Then add a row to the table in the [README](../README.md) of this repository, and [publish](publishing.md) it.
