# Publish on npm

**A published version can never be changed**, and its number can never be used again, not even after it was deleted. So look at the package before you publish it.

## Once: your npm account

1. Create an account at [npmjs.com](https://www.npmjs.com/signup) and turn on two-factor authentication.
2. For a name with a scope, such as `@my-scope/store-banner`, the scope must be your user name or an [organization](https://www.npmjs.com/org/create) of yours.
3. Sign in on your computer:

```bash
npm login --registry=https://registry.npmjs.org/
```

Never write an npm token into a file of this repository.

## Each time

**1. Set the version** in `projects/<library>/package.json`. Each library has its own.

| What changed | Example |
|---|---|
| A defect is corrected | 1.0.0 to 1.0.1 |
| Something new, and all shops can update without work | 1.0.1 to 1.1.0 |
| A shop has to change something, or needs a newer Spartacus or Angular | 1.1.0 to 2.0.0 |

**2. Test and build:**

```bash
npm test -- my-library
npm run pack -- my-library
```

**3. Try the package file** [in a storefront](develop.md#try-a-library-in-a-storefront).

**4. Look at what will be published.** There must be no secret, no test and no source that you do not want to show.

```bash
tar tzf dist/my-library-1.0.1.tgz
```

For a name with a scope, the file is called `my-scope-store-banner-1.0.1.tgz`.

**5. Commit and push the version**, so that the sources of each version can be found.

**6. Publish.** npm asks for your second factor.

```bash
npm publish ./dist/my-library
```

**Publish the folder in `dist/`, never the one in `projects/`.** The one in `projects/` has only the sources, and npm refuses it.

**If other libraries use this one, publish it first.** npm cannot install `easy-google-pay-sap` before `easy-wallets-sap` is there.

**7. Mark the commit:**

```bash
git tag my-library@1.0.1
git push origin my-library@1.0.1
```

**8. See that it is there:** `npm view <name-on-npm> version --registry=https://registry.npmjs.org/`

## A version to try

Give it a version such as `1.1.0-beta.1` and publish it with a tag. Shops get it only if they ask for it.

```bash
npm publish ./dist/my-library --tag beta
```

## Something went wrong

| You see | Reason |
|---|---|
| 401, or "need auth" | You are not signed in. Run `npm login` again, with the registry as above |
| 403, "cannot publish over the previously published versions" | This version exists. Take the next number |
| 403, "you do not have permission" | The name belongs to somebody else, or the scope is not yours |
| "Publish the built package" | You tried to publish the sources. Publish `./dist/<library>` |
| A bad version is out | Publish a corrected one. Then warn about the bad one: `npm deprecate <name>@<version> "Use 1.0.2"` |

The packages always go to npmjs.com, even if your computer uses another registry. The build writes this into each package.
