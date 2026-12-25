// Puts the packages on npm, each as a package of its own: every one whose version isn't there yet. They are built at
// the same time and published one after the other, what others need first. See RELEASING.md.
//   node packages/release.mjs [--dry-run] [name ...]     only these (default: all that aren't "private")
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { home, inOrder, isMain, readPackages } from './build.mjs';
import { pack } from './pack.mjs';

/** What to publish, in order. onNpm(npm, version) says if that version is there. Throws if it can't be done right. */
export async function plan(packages, names, onNpm) {
  const hidden = names.filter((n) => packages[n] && !packages[n].released);
  if (hidden.length) throw new Error(`${hidden.join(', ')} can't be released: "private" is true in its package.json`);
  const wanted = names.length ? names : Object.keys(packages).filter((n) => packages[n].released);
  if (!wanted.length) return [];
  const order = await inOrder(packages, wanted, (name) => name);
  const missing = new Set();
  await Promise.all(order.map(async (n) => (await onNpm(packages[n].npm, packages[n].version)) || missing.add(n)));
  const without = order.filter((n) => missing.has(n) && !wanted.includes(n));
  if (without.length) throw new Error(`Release ${without.join(', ')} too: the others need ${without.length > 1 ? 'them' : 'it'}, and that version isn't on npm`);
  return order.filter((n) => missing.has(n));
}

async function onNpm(npm, version) {
  const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(npm)}/${version}`);
  if (res.status !== 200 && res.status !== 404) throw new Error(`npm answered ${res.status} about ${npm}`);
  return res.ok;
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  // npm keeps the flag for itself when the -- before it is forgotten, and only says so here.
  const dry = args.includes('--dry-run') || process.env.npm_config_dry_run === 'true';
  delete process.env.npm_config_dry_run; // or npm pack would write no files
  const git = (...a) => execFileSync('git', a, { cwd: home, encoding: 'utf8' }).trim();
  const packages = readPackages();
  const todo = await plan(packages, args.filter((a) => a !== '--dry-run'), onNpm);
  const label = (n) => `${packages[n].npm}@${packages[n].version}`;
  if (!todo.length) console.log('Nothing to release: every version is on npm already.');
  else if (!dry) {
    git('fetch', '--quiet', 'origin', 'main');
    if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== git('rev-parse', 'FETCH_HEAD')) throw new Error('Release only from the newest main, with nothing changed');
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zboard-core-release-'));
  try {
    const files = todo.length ? Object.fromEntries((await pack(tmp, todo)).map((p) => [p.name, p.file])) : {};
    for (const n of todo) {
      console.log(`\n${dry ? 'Would publish' : 'Publishing'} ${label(n)}`);
      execFileSync('npm', ['publish', files[n], '--access', 'public', ...(dry ? ['--dry-run'] : [])], { stdio: 'inherit', shell: process.platform === 'win32' });
      if (dry) continue;
      try {
        git('tag', label(n));
        git('push', '--quiet', 'origin', `refs/tags/${label(n)}`);
      } catch (e) {
        console.error(`${label(n)} is on npm, but its git tag wasn't made: ${e.message}`);
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
