// Runs the tests of libraries in Chrome. node tools/test.mjs [library ...]. Without a name: all of them.
import { spawnSync } from 'node:child_process';
import { libraries } from './libraries.mjs';

const failed = libraries(process.argv.slice(2)).filter((library) => {
  console.log(`\n${library}`);
  return spawnSync('node_modules/.bin/ng', ['test', library, '--watch=false'], { stdio: 'inherit' }).status !== 0;
});
if (failed.length) {
  console.error(`Failed: ${failed.join(', ')}`);
  process.exit(1);
}
