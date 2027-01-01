// Publishes the package files in dist/ whose version is not on npm yet. Made for .github/workflows/publish.yml.
// node tools/publish.mjs. It can run again after a failure: what is on npm already is left out.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { libraries, readJson } from './libraries.mjs';

const registry = process.env.PUBLISH_REGISTRY ?? 'https://registry.npmjs.org/';

// libraries() names a library after the ones that it uses, so npm always knows those first.
const packages = libraries([]).map((library) => {
  const { name, version } = readJson(`projects/${library}/package.json`);
  const file = `dist/${name.replace('@', '').replace('/', '-')}-${version}.tgz`;
  if (!existsSync(file)) {
    throw new Error(`${file} is missing. Run npm run pack first`);
  }
  return { name, version, file };
});

let count = 0;
for (const { name, version, file } of packages) {
  const there = await published(name, version);
  if (there) {
    console.log(`Already on npm: ${name} ${version}`);
    if (there.dist?.integrity !== integrity(file)) {
      console.log(`::warning::${name} differs from ${version} on npm, and is not published. If you changed it, it needs a new version`);
    }
    continue;
  }
  // A version such as 1.1.0-beta.1 gets the tag "beta", so that shops get it only if they ask for it.
  const tag = /-([a-z]+)/i.exec(version)?.[1] ?? (version.includes('-') ? 'next' : 'latest');
  execFileSync('npm', ['publish', `./${file}`, '--access', 'public', '--tag', tag, '--registry', registry], { stdio: 'inherit' });
  count++;
}
console.log(count ? `Published ${count}.` : '::warning::Nothing was published: npm has all these versions already');

/** What npm knows about this version, or undefined. Any other answer than yes or no stops, to publish nothing by mistake. */
async function published(name, version) {
  const response = await fetch(`${registry}${name.replace('/', '%2f')}`, { headers: { 'cache-control': 'no-cache' } });
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(`npm answered ${response.status} for ${name}`);
  }
  return (await response.json()).versions?.[version];
}

function integrity(file) {
  return `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`;
}
