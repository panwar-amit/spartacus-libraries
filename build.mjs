// Builds the package into dist/, in the form that Angular expects of a library: partly compiled, finished by the shop's own build.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const NAME = 'agentic-shopping-assistant-sap';
for (const folder of ['dist', 'out']) {
  rmSync(folder, { recursive: true, force: true });
}
execFileSync('node_modules/.bin/ngc', ['-p', 'tsconfig.lib.json'], { stdio: 'inherit' });
await build({
  entryPoints: { [NAME]: 'out/index.js' },
  outdir: 'dist/fesm2022',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  splitting: true, // the open chat stays a file of its own, loaded when a customer opens it
  format: 'esm',
  target: 'es2022',
  charset: 'utf8', // the shop's build finds what it has to finish by the letter ɵ, and not if it is escaped
  packages: 'external',
});
if (!readFileSync(`dist/fesm2022/${NAME}.mjs`, 'utf8').includes('ɵɵngDeclareComponent')) {
  throw new Error('The package would not work in a shop: its components are not marked for the Angular linker');
}
cpSync('out', 'dist/types', { recursive: true, filter: (file) => !/\.js$/.test(file) });

const { private: _, scripts, devDependencies, ...published } = JSON.parse(readFileSync('package.json', 'utf8'));
writeFileSync(
  'dist/package.json',
  JSON.stringify(
    {
      ...published,
      publishConfig: { access: 'public' },
      sideEffects: false,
      type: 'module',
      module: `fesm2022/${NAME}.mjs`,
      typings: 'types/index.d.ts',
      exports: {
        './package.json': './package.json',
        '.': { types: './types/index.d.ts', default: `./fesm2022/${NAME}.mjs` },
      },
    },
    null,
    2,
  ),
);
for (const file of ['README.md', 'LICENSE']) {
  copyFileSync(file, `dist/${file}`);
}
