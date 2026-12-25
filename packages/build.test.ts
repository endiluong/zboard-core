import { expect, test } from 'vitest';
import { inOrder, readPackages } from './build.mjs';
import { plan } from './release.mjs';

const pkg = (npm: string, needs: string[] = [], released = true) => ({ npm, version: '1.0.0', released, needs });
const packages = { react: pkg('x-react', ['core', 'dom']), core: pkg('x'), dom: pkg('x-dom', ['core']), vue: pkg('x-vue', ['core', 'dom'], false) };
const npmHas = (...there: string[]) => async (npm: string) => there.includes(npm);

test('a package starts after what it needs, and the others at the same time', async () => {
  const log: string[] = [];
  await inOrder(packages, [], async (name: string) => {
    log.push(`${name} starts`);
    await new Promise((r) => setTimeout(r, 5));
    log.push(`${name} ends`);
  });
  expect(log.slice(0, 4)).toEqual(['core starts', 'core ends', 'dom starts', 'dom ends']);
  expect(log.slice(4, 6).sort()).toEqual(['react starts', 'vue starts']);
  expect(log).toHaveLength(8);
});

test('one package brings only what it needs', async () => {
  expect(await inOrder(packages, ['dom'], (name: string) => name)).toEqual(['core', 'dom']);
  await expect(inOrder(packages, ['nope'], (name: string) => name)).rejects.toThrow('no package "nope"');
  await expect(inOrder({ a: pkg('a', ['b']), b: pkg('b', ['a']) }, [], (name: string) => name)).rejects.toThrow('need each other');
});

test('a release takes what is not on npm yet, what others need first, and no private package', async () => {
  expect(await plan(packages, [], npmHas())).toEqual(['core', 'dom', 'react']);
  expect(await plan(packages, [], npmHas('x', 'x-dom'))).toEqual(['react']);
  expect(await plan(packages, [], npmHas('x', 'x-dom', 'x-react'))).toEqual([]);
  expect(await plan(packages, ['dom'], npmHas('x'))).toEqual(['dom']);
});

test('a release that would leave a package broken or show a private one is refused', async () => {
  await expect(plan(packages, ['react'], npmHas('x'))).rejects.toThrow('Release dom too');
  await expect(plan(packages, ['vue'], npmHas())).rejects.toThrow('vue can\'t be released');
});

test('every package here is named after the repo', () => {
  for (const [folder, { npm }] of Object.entries(readPackages()) as [string, { npm: string }][]) expect(npm).toBe(folder === 'core' ? 'zboard-core' : `zboard-core-${folder}`);
});
