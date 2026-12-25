// Checks the types of every package and of the tests, all at the same time.
//   node packages/typecheck.mjs [name ...]     only these ("tests" for the tests)
import path from 'node:path';
import { home, readPackages, run, TSC } from './build.mjs';

const all = [...Object.keys(readPackages()), 'tests'];
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
const unknown = names.filter((n) => !all.includes(n));
if (unknown.length) throw new Error(`There is no ${unknown.join(', ')}. There are: ${all.join(', ')}`);
await Promise.all(
  names.map(async (name) => {
    try {
      await run(process.execPath, [TSC, '-p', path.join(home, name === 'tests' ? 'tsconfig.tests.json' : name)]);
      console.log(`${name}: types are fine`);
    } catch (e) {
      console.error(`${name}:\n${e.stdout || e.message}`);
      process.exitCode = 1;
    }
  })
);
