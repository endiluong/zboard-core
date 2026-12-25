// Packs the packages the way npm would get them, one .tgz each. The tests and the example never need this: they
// read the TypeScript source.
//   node packages/pack.mjs [folder]     the .tgz files go there (default: packages/dist)
import fs from 'node:fs';
import path from 'node:path';
import { build, home, isMain, run } from './build.mjs';

/** The package.json for npm: without what only this repo understands (the source condition, scripts, development tools). */
export function published({ devDependencies, scripts, exports, ...rest }) {
  const { 'zb-source': source, ...entry } = exports['.'];
  return { ...rest, exports: { '.': entry } };
}

/** Builds and packs names and what they need (default: all). Answers them in the order they depend on each other. */
export async function pack(to, names = []) {
  const built = await build(names);
  fs.rmSync(to, { recursive: true, force: true });
  return Promise.all(
    built.map(async (name) => {
      const from = path.join(home, name);
      const stage = path.join(to, name);
      fs.cpSync(path.join(from, 'dist'), path.join(stage, 'dist'), { recursive: true });
      fs.copyFileSync(path.join(from, 'README.md'), path.join(stage, 'README.md'));
      fs.copyFileSync(path.join(home, '../LICENSE'), path.join(stage, 'LICENSE'));
      fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify(published(JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8'))), null, 2) + '\n');
      const { stdout } = await run('npm', ['pack', '--json', '--pack-destination', to], { cwd: stage, shell: process.platform === 'win32' });
      const [{ filename, size, files }] = Object.values(JSON.parse(stdout));
      fs.rmSync(stage, { recursive: true });
      return { name, file: path.join(to, filename), size, files: files.map((f) => f.path) };
    })
  );
}

if (isMain(import.meta.url)) {
  for (const { name, file, size, files } of await pack(path.resolve(process.argv[2] ?? path.join(home, 'dist')))) console.log(`${name}: ${file} (${(size / 1024).toFixed(1)} kB, ${files.length} files)`);
}
