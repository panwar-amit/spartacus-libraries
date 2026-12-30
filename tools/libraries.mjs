// What all tools know: which libraries there are, which of them somebody named, and which ones they need.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

/** The folder names in projects/, or only the ones that were asked for. A library comes after the ones that it uses. */
export function libraries(asked) {
  const all = readdirSync('projects').filter((name) => existsSync(`projects/${name}/package.json`));
  const unknown = asked.filter((name) => !all.includes(name));
  if (unknown.length) {
    console.error(`There is no library ${unknown.join(', ')}. There are: ${all.join(', ')}`);
    process.exit(1);
  }
  const chosen = asked.length ? asked : all;
  return withUsed(chosen, all).filter((name) => chosen.includes(name));
}

/** The libraries of this repository that the given ones use. They must be in dist/ first. */
export function used(names) {
  const all = readdirSync('projects').filter((name) => existsSync(`projects/${name}/package.json`));
  return withUsed(names, all).filter((name) => !names.includes(name));
}

function withUsed(names, all, found = []) {
  for (const name of names) {
    const { dependencies = {} } = readJson(`projects/${name}/package.json`);
    withUsed(all.filter((other) => readJson(`projects/${other}/package.json`).name in dependencies), all, found);
    if (!found.includes(name)) {
      found.push(name);
    }
  }
  return found;
}

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
