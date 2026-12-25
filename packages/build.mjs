// The packages, what each needs, and their build: plain JavaScript with types in packages/<name>/dist. A package
// starts as soon as the ones it needs are built, so those that don't need each other build at the same time.
// A new folder with a package.json in packages/ is a new package: nothing to add here.
//   node packages/build.mjs [name ...]     these and what they need (default: all)
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

export const home = path.dirname(fileURLToPath(import.meta.url));
export const run = promisify(execFile);
export const TSC = path.join(home, '../node_modules/typescript/bin/tsc');

/** { core: { npm, version, released, needs } }, by folder. released: not "private" in its package.json. */
export function readPackages(dir = home) {
  const found = {};
  for (const name of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, name, 'package.json');
    if (!fs.existsSync(file)) continue;
    const { name: npm, version, private: hidden, dependencies = {} } = JSON.parse(fs.readFileSync(file, 'utf8'));
    found[name] = { npm, version, released: !hidden, dependencies };
  }
  const byNpm = Object.fromEntries(Object.entries(found).map(([name, p]) => [p.npm, name]));
  return Object.fromEntries(Object.entries(found).map(([name, { dependencies, ...p }]) => [name, { ...p, needs: Object.keys(dependencies).flatMap((d) => byNpm[d] ?? []) }]));
}

/** Runs job(name) for names and what they need, each once and after its needs. Answers the results in that order. */
export async function inOrder(packages, names, job) {
  const started = new Map();
  const start = (name, from = []) => {
    if (!packages[name]) throw new Error(`There is no package "${name}". There are: ${Object.keys(packages).join(', ')}`);
    if (from.includes(name)) throw new Error(`These packages need each other: ${[...from, name].join(' -> ')}`);
    if (!started.has(name)) {
      const needs = packages[name].needs.map((n) => start(n, [...from, name]));
      started.set(name, Promise.all(needs).then(() => job(name)));
    }
    return started.get(name);
  };
  for (const name of names.length ? names : Object.keys(packages)) start(name);
  return Promise.all(started.values());
}

/** One package's build, against the built types of those it needs, so its published types are checked too. */
async function buildOne(name) {
  const from = path.join(home, name);
  const dist = path.join(from, 'dist');
  fs.rmSync(dist, { recursive: true, force: true });
  const flags = { noEmit: false, declaration: true, rewriteRelativeImportExtensions: true, rootDir: path.join(from, 'src'), outDir: dist, customConditions: '' };
  try {
    await run(process.execPath, [TSC, '-p', from, ...Object.entries(flags).flatMap(([k, v]) => [`--${k}`, String(v)])], { cwd: home });
  } catch (e) {
    throw new Error(`${name} doesn't build:\n${e.stdout || e.message}`);
  }
  return name;
}

export const build = (names = []) => inOrder(readPackages(), names, buildOne);

export const isMain = (url) => !!process.argv[1] && fileURLToPath(url) === path.resolve(process.argv[1]);
if (isMain(import.meta.url)) {
  const from = performance.now();
  const built = await build(process.argv.slice(2));
  console.log(`Built ${built.join(', ')} in ${((performance.now() - from) / 1000).toFixed(1)} s`);
}
