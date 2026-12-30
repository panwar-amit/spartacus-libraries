// Runs the tests of libraries in Chrome. node tools/test.mjs [library ...]. Without a name: all of them.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { libraries, used } from './libraries.mjs';

const asked = libraries(process.argv.slice(2));
const needed = used(asked).concat(asked.filter((name) => asked.some((other) => used([other]).includes(name))));
if (needed.length) {
  // The tests of a library use the built form of the others, as a shop does.
  execFileSync('node', ['tools/build.mjs', ...new Set(needed)], { stdio: 'inherit' });
}
// A theme has only style sheets, and no tests.
const failed = asked.filter((library) => existsSync(`projects/${library}/src`)).filter((library) => {
  console.log(`\n${library}`);
  return spawnSync('node_modules/.bin/ng', ['test', library, '--watch=false'], { stdio: 'inherit' }).status !== 0;
});
if (failed.length) {
  console.error(`Failed: ${failed.join(', ')}`);
  process.exit(1);
}
