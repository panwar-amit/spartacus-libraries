# Publish on npm

**A published version can never be changed**, and its number can never be used again, not even after it was deleted. So look at the package before you publish it.

GitHub publishes the libraries when you create a release: it tests and builds all of them, and puts every version on npm that is not there yet.

## Once: give GitHub the access

1. Create an account at [npmjs.com](https://www.npmjs.com/signup) and turn on two-factor authentication. The libraries here have names with the scope `@amitpanwar`, an [organization](https://docs.npmjs.com/creating-an-organization) on npm. Your account must be a member that may publish there. For a scope of your own, change the names.
2. At npmjs.com, create a [granular access token](https://docs.npmjs.com/creating-and-viewing-access-tokens): all packages, or the scope `@amitpanwar`; **read and write (publish and stage)**, **bypass two-factor authentication**, and a near end date. GitHub cannot type your second factor.
3. Store it in this repository. The command asks for the token:

```bash
gh secret set NPM_TOKEN --repo panwar-amit/spartacus-libraries
```

4. Store the access to SAP's npm registry, which the build needs for `@spartacus`. It is the `.npmrc` of your storefront, see [Develop](develop.md#what-you-need):

```bash
gh secret set SAP_NPMRC --repo panwar-amit/spartacus-libraries < .npmrc
```

Never write a token into a file of this repository.

**Without a token, later:** once a library is on npm, its settings there can name this repository and the workflow `publish.yml` as [trusted publisher](https://docs.npmjs.com/trusted-publishers), with "npm publish" allowed. Do this just before a release: npm drops the setting if nothing is published within two days. When all libraries have it, delete the secret `NPM_TOKEN`. A new library needs a token for its first version.

## Each time

**1. Set the version** in `projects/<library>/package.json`. Each library has its own. A library that keeps its version is not published, and the release warns you if it was changed.

| What changed | Example |
|---|---|
| A defect is corrected | 1.0.0 to 1.0.1 |
| Something new, and all shops can update without work | 1.0.1 to 1.1.0 |
| A shop has to change something, or needs a newer Spartacus or Angular | 1.1.0 to 2.0.0 |

**2. Try the package file** [in a storefront](develop.md#try-a-library-in-a-storefront), and look at what it contains. There must be no secret, no test and no source that you do not want to show.

```bash
npm run pack -- my-library
```

```bash
tar tzf dist/my-library-1.0.1.tgz
```

**3. Merge it into `main`.** The pull request runs the same tests and the same build, and publishes nothing.

**4. Create a release** on GitHub from `main`. One release is for all libraries, so its tag is only a name, for example the date:

```bash
gh release create 2027-01-31 --repo panwar-amit/spartacus-libraries --target main --generate-notes
```

**5. See that it is there:** the run of "Publish" under Actions names each library. Or ask npm: `npm view <name-on-npm> version --registry=https://registry.npmjs.org/`

If the run stops in the middle, correct the reason and run it again. What is on npm already is left out.

## A version to try

Give it a version such as `1.1.0-beta.1`. The release then publishes it with the tag `beta`, and shops get it only if they ask for it: `npm install my-library@beta`.

## Something went wrong

| You see | Reason |
|---|---|
| "The secret SAP_NPMRC is missing" | See [above](#once-give-github-the-access). Pull requests need it too. Those from a fork never get it, so GitHub cannot build them: try them on your computer |
| 401 or 403 from SAP's registry | The access in `SAP_NPMRC` has ended. Store the new `.npmrc` |
| "need auth", 401 or 404 while publishing | `NPM_TOKEN` is missing or has ended, or the library has no trusted publisher |
| "Nothing was published" | npm has all versions already. Set a new one |
| 403, "cannot publish over the previously published versions" | This version was there before and was deleted. Take the next number |
| 403, "you do not have permission" | The name belongs to somebody else, or the scope is not yours |
| "Publish the built package" | You tried to publish the sources by hand. Create a release |
| A bad version is out | Publish a corrected one. Then warn about the bad one: `npm deprecate <name>@<version> "Use 1.0.2"` |

The packages always go to npmjs.com, even if your computer uses another registry. The build writes this into each package.
