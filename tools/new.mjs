// Creates a library that builds and has a test. node tools/new.mjs my-library [name-on-npm]
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { readJson } from './libraries.mjs';

const [library, npmName = library] = process.argv.slice(2);
const REPOSITORY = 'https://github.com/panwar-amit/spartacus-libraries';
const folder = `projects/${library}`;
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(library ?? '') || !/^(@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(npmName)) {
  stop('Usage: npm run new -- my-library [name-on-npm]. Small letters, digits and hyphens only.');
}
if (existsSync(folder)) {
  stop(`${folder} exists already.`);
}

const type = library.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('');
const versions = readJson('package.json').devDependencies;
const angular = versions['@angular/core'].replace(/\.\d+$/, '.0');
const files = {
  'package.json': json({
    name: npmName,
    version: '0.1.0',
    description: 'TODO: one sentence about what a shop gets',
    keywords: ['sap-commerce', 'composable-storefront', 'spartacus', 'angular'],
    homepage: `${REPOSITORY}/tree/main/${folder}#readme`,
    repository: { type: 'git', url: `git+${REPOSITORY}.git`, directory: folder },
    license: 'Apache-2.0',
    author: 'Amit Panwar',
    private: true,
    scripts: { prepublishOnly: "echo 'This folder has the sources. Publish the built package, see docs/publishing.md' && exit 1" },
    peerDependencies: {
      '@angular/common': angular,
      '@angular/core': angular,
      '@spartacus/core': versions['@spartacus/core'],
      '@spartacus/storefront': versions['@spartacus/storefront'],
      rxjs: '^7.8.0',
    },
    dependencies: { tslib: versions.tslib },
  }),
  'tsconfig.lib.json': json({
    extends: '../../tsconfig.json',
    compilerOptions: { rootDir: 'src', outDir: `../../out/${library}`, declaration: true, types: [] },
    angularCompilerOptions: { compilationMode: 'partial' },
    files: ['src/index.ts'],
  }),
  'tsconfig.spec.json': json({
    extends: '../../tsconfig.json',
    compilerOptions: { outDir: `../../out/${library}/spec`, types: ['jasmine'] },
    include: ['src/**/*.spec.ts'],
  }),
  'README.md': `# ${type}

TODO: what it does for a shop, in two sentences.

## What you need

Composable storefront ${versions['@spartacus/core'].replace(/^[~^]/, '').replace(/\.\d+$/, '')}, Angular ${angular.match(/\d+/)[0]}.

## Install

\`\`\`bash
npm install ${npmName}
\`\`\`

\`\`\`ts
import { ${type}Module } from '${npmName}';

@NgModule({
  imports: [/* ... */ SpartacusModule, ${type}Module],
})
export class AppModule {}
\`\`\`

## Licence

[Apache 2.0](${REPOSITORY}/blob/main/LICENSE)
`,
  'src/index.ts': `// Everything that a shop may use. The rest is private and can change at any time.
export { ${type}Component } from './lib/${library}.component';
export { ${type}Module } from './lib/${library}.module';
`,
  [`src/lib/${library}.component.ts`]: `import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: '${library}',
  template: '<p>${type} works</p>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ${type}Component {}
`,
  [`src/lib/${library}.component.spec.ts`]: `import { TestBed } from '@angular/core/testing';
import { ${type}Component } from './${library}.component';

describe('${type}Component', () => {
  it('shows its text', () => {
    const page = TestBed.createComponent(${type}Component);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('${type} works');
  });
});
`,
  [`src/lib/${library}.module.ts`]: `import { NgModule } from '@angular/core';
import { CmsConfig, provideConfig } from '@spartacus/core';
import { ${type}Component } from './${library}.component';

/** What a shop imports. Shows the component wherever the CMS has a component of the type ${type}Component. */
@NgModule({
  imports: [${type}Component],
  providers: [provideConfig(<CmsConfig>{ cmsComponents: { ${type}Component: { component: ${type}Component } } })],
})
export class ${type}Module {}
`,
};
mkdirSync(`${folder}/src/lib`, { recursive: true });
for (const [name, content] of Object.entries(files)) {
  writeFileSync(`${folder}/${name}`, content);
}
const workspace = readJson('angular.json');
workspace.projects[library] = {
  projectType: 'library',
  root: folder,
  sourceRoot: `${folder}/src`,
  prefix: library,
  architect: {
    test: {
      builder: '@angular/build:karma',
      options: { polyfills: ['zone.js', 'zone.js/testing'], tsConfig: `${folder}/tsconfig.spec.json`, browsers: 'ChromeHeadless' },
    },
  },
};
writeFileSync('angular.json', json(workspace));
console.log(`Created ${folder}. Next: npm test -- ${library} && npm run build -- ${library}`);

function json(value) {
  return JSON.stringify(value, null, 2) + '\n';
}

function stop(why) {
  console.error(why);
  process.exit(1);
}
