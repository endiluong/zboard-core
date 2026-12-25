import { expect, test } from 'vitest';
import { checkImports } from './check-imports.mjs';

const one = (file: string, code: string) => checkImports({ [file]: code });

test('each package may import only what is below it', () => {
  expect(one('packages/core/src/a.ts', `import { b } from './store/b.ts';`)).toEqual([]);
  expect(one('packages/core/src/a.ts', `import React from 'react';`)).toHaveLength(1);
  expect(one('packages/core/src/a.ts', `import { x } from 'zboard-core-dom';`)).toHaveLength(1);
  expect(one('packages/dom/src/a.ts', `import { createBoard } from 'zboard-core';`)).toEqual([]);
  expect(one('packages/dom/src/a.ts', `const r = await import("react-dom/client");`)).toHaveLength(1);
  expect(one('packages/react/src/a.tsx', `import { useRef } from 'react';\nimport 'zboard-core-dom';`)).toEqual([]);
  expect(one('packages/react/src/a.tsx', `export { ref } from 'vue';`)).toHaveLength(1);
});

test('packages are used by name, not by a path into their files', () => {
  expect(one('example/App.tsx', `import { createBoard } from 'zboard-core';`)).toEqual([]);
  expect(one('example/App.tsx', `import { a } from 'zboard-core/src/a.ts';`)).toHaveLength(1);
  expect(one('example/App.tsx', `import { a } from '../packages/core/src/a.ts';`)).toHaveLength(1);
  expect(one('packages/dom/src/a.ts', `import { a } from '../../core/src/a.ts';`)).toHaveLength(1);
});

test('text in strings and comments neither hides an import nor counts as one', () => {
  const after = (code: string) => `const accept = 'image/*';\n${code}\n/** doc */`;
  expect(one('packages/core/src/a.ts', after(`import React from 'react';`))).toHaveLength(1);
  expect(one('example/App.tsx', after(`const m = await import('zboard-core/src/board.ts');`))).toHaveLength(1);
  expect(one('packages/core/src/a.ts', `const s = "moved from 'inbox'";\n// taken from 'react'\n/* import 'vue' */`)).toEqual([]);
});

test('what cannot be checked is an error in a package', () => {
  expect(one('packages/core/src/a.ts', 'const m = await import(name);')).toHaveLength(1);
  expect(one('packages/core/src/a.ts', 'const = ;')).toHaveLength(1);
});

test('a package without rules is an error', () => {
  expect(one('packages/new/src/a.ts', '')).toHaveLength(1);
});

test("a comment can't bring the DOM's types back", () => {
  expect(one('packages/core/src/a.ts', `/// <reference lib="dom" />\nexport const a = 1;`)).toHaveLength(1);
  expect(one('packages/core/src/a.ts', `// see <reference> below\nexport const a = '/// <reference lib="dom" />';`)).toEqual([]);
});
