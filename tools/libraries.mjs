// What all tools know: which libraries there are, and which of them somebody named.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

/** The folder names in projects/, or only the ones that were asked for. */
export function libraries(asked) {
  const all = readdirSync('projects').filter((name) => existsSync(`projects/${name}/package.json`));
  const unknown = asked.filter((name) => !all.includes(name));
  if (unknown.length) {
    console.error(`There is no library ${unknown.join(', ')}. There are: ${all.join(', ')}`);
    process.exit(1);
  }
  return asked.length ? asked : all;
}

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
