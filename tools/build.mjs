// Builds libraries into dist/, in the form that Angular expects of a library: partly compiled, finished by the shop's own build.
// node tools/build.mjs [--pack] [library ...]. Without a name: all of them. --pack also makes the package file for npm.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { libraries, readJson } from './libraries.mjs';

const options = process.argv.slice(2);
for (const library of libraries(options.filter((o) => o !== '--pack'))) {
  await buildOne(library);
  if (options.includes('--pack')) {
    execFileSync('npm', ['pack', `./dist/${library}`, '--pack-destination', 'dist'], { stdio: 'inherit' });
  }
}

async function buildOne(library) {
  const [source, out, dist] = [`projects/${library}`, `out/${library}`, `dist/${library}`];
  const { private: _, scripts, devDependencies, ...published } = readJson(`${source}/package.json`);
  const file = published.name.replace('@', '').replace('/', '-');
  for (const folder of [out, dist]) {
    rmSync(folder, { recursive: true, force: true });
  }
  execFileSync('node_modules/.bin/ngc', ['-p', `${source}/tsconfig.lib.json`], { stdio: 'inherit' });
  await build({
    entryPoints: { [file]: `${out}/index.js` },
    outdir: `${dist}/fesm2022`,
    outExtension: { '.js': '.mjs' },
    bundle: true,
    splitting: true, // what a library loads later stays a file of its own
    format: 'esm',
    target: 'es2022',
    charset: 'utf8', // the shop's build finds what it has to finish by the letter ɵ, and not if it is escaped
    packages: 'external',
  });
  if (!/ɵɵngDeclare/.test(readFileSync(`${dist}/fesm2022/${file}.mjs`, 'utf8'))) {
    throw new Error(`${library} would not work in a shop: nothing in it is marked for the Angular linker`);
  }
  cpSync(out, `${dist}/types`, { recursive: true, filter: (f) => !/\.js$|\/spec$/.test(f) });
  const complete = {
    ...published,
    publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' },
    sideEffects: false,
    type: 'module',
    module: `fesm2022/${file}.mjs`,
    typings: 'types/index.d.ts',
    exports: {
      './package.json': './package.json',
      '.': { types: './types/index.d.ts', default: `./fesm2022/${file}.mjs` },
    },
  };
  writeFileSync(`${dist}/package.json`, JSON.stringify(complete, null, 2) + '\n');
  copyFileSync(`${source}/README.md`, `${dist}/README.md`);
  copyFileSync(existsSync(`${source}/LICENSE`) ? `${source}/LICENSE` : 'LICENSE', `${dist}/LICENSE`);
  console.log(`Built ${published.name} ${published.version} into ${dist}`);
}
