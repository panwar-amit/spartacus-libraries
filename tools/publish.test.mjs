// Runs tools/publish.mjs against a pretended npm in a folder with two small libraries.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';

const folder = mkdtempSync(join(tmpdir(), 'publish-'));
const env = { ...process.env, npm_config_cache: join(folder, 'cache'), npm_config_userconfig: join(folder, 'npmrc') };
let server, registry, known, order, broken;

before(async () => {
  cpSync('tools', join(folder, 'tools'), { recursive: true });
  // "a-user" comes first in the alphabet, and needs "b-base" on npm before it.
  library('a-user', '1.1.0-beta.1', { '@shop/b-base-sap': '^1.0.0' });
  library('b-base', '1.0.0', {});
  server = createServer(async (request, response) => {
    const name = decodeURIComponent(request.url.slice(1));
    let body = '';
    for await (const part of request) body += part;
    if (request.method === 'PUT') {
      const sent = JSON.parse(body);
      order.push(`${name} ${Object.keys(sent['dist-tags'])}`);
      known[name] = { ...sent, versions: { ...known[name]?.versions, ...sent.versions } };
    }
    response.statusCode = broken ? 503 : known[name] ? 200 : 404;
    response.end(JSON.stringify(known[name] ?? {}));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  registry = `http://127.0.0.1:${server.address().port}/`;
  writeFileSync(join(folder, 'npmrc'), `${registry.slice(5)}:_authToken=pretended\n`);
});
beforeEach(() => ([known, order, broken] = [{}, [], false]));
after(() => {
  server.close();
  rmSync(folder, { recursive: true, force: true });
});

test('publishes what others need first, and a beta not as latest', async () => {
  const { code, output } = await publish();
  assert.equal(code, 0, output);
  assert.deepEqual(order, ['@shop/b-base-sap latest', '@shop/a-user-sap beta']);
});

test('leaves out what npm has already', async () => {
  await publish();
  order = [];
  const { code, output } = await publish();
  assert.equal(code, 0, output);
  assert.deepEqual(order, []);
  assert.match(output, /Nothing was published/);
  assert.doesNotMatch(output, /differs/);
});

test('warns about a changed library that kept its version', async () => {
  known['@shop/b-base-sap'] = { versions: { '1.0.0': { dist: { integrity: 'sha512-other' } } } };
  const { output } = await publish();
  assert.match(output, /::warning::@shop\/b-base-sap differs from 1\.0\.0/);
  assert.deepEqual(order, ['@shop/a-user-sap beta']);
});

test('publishes nothing if npm gives no clear answer', async () => {
  broken = true;
  const { code } = await publish();
  assert.notEqual(code, 0);
  assert.deepEqual(order, []);
});

function library(name, version, dependencies) {
  const source = join(folder, 'projects', name);
  mkdirSync(source, { recursive: true });
  mkdirSync(join(folder, 'dist'), { recursive: true });
  writeFileSync(join(source, 'package.json'), JSON.stringify({ name: `@shop/${name}-sap`, version, dependencies }));
  execFileSync('npm', ['pack', `./projects/${name}`, '--pack-destination', 'dist'], { cwd: folder, env, stdio: 'ignore' });
}

function publish() {
  return new Promise((done) => {
    const run = spawn('node', ['tools/publish.mjs'], { cwd: folder, env: { ...env, PUBLISH_REGISTRY: registry } });
    let output = '';
    run.stdout.on('data', (part) => (output += part));
    run.stderr.on('data', (part) => (output += part));
    run.on('close', (code) => done({ code, output }));
  });
}
