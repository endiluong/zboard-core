// The engine's own numbers in the README: what one pointer move costs on a board of 10,000 elements, how often React
// renders during a drag, and how big the packages are. Each time is the median of 5 rounds.
//   npm run build && npm run build -w example && node media/bench.mjs
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { createBoard } from '../packages/core/dist/index.js';
import { center, launch, serveExample } from '../e2e/lib.mjs';

const MOVES = 2000;
const elements = Array.from({ length: 10_000 }, (_, i) => ({ id: `${i}`, type: 'note', x: (i % 100) * 260, y: Math.floor(i / 100) * 160, w: 240, h: 140, z: i, parent: null, order: null }));
const input = (over) => ({ pointerId: 1, pointerType: 'mouse', clientX: 0, clientY: 0, button: 0, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, time: 0, ...over });

/** Milliseconds for one pointer move, with everything a listener would get. */
function perMove({ selected = [], hit, button = 0 }) {
  const rounds = Array.from({ length: 5 }, () => {
    const board = createBoard({ elements, host: { hitAt: () => hit, canvasRect: () => ({ x: 0, y: 0, w: 1200, h: 800 }) } });
    let heard = 0;
    board.subscribeFrame(() => heard++);
    board.select(selected);
    board.pointerDown(input({ button }));
    const from = performance.now();
    for (let i = 1; i <= MOVES; i++) board.pointerMove(input({ clientX: 10 + (i % 500), clientY: 10 + (i % 300), button: -1, time: i }));
    const ms = performance.now() - from;
    if (heard < MOVES / 2) throw new Error(`only ${heard} of ${MOVES} moves did something`);
    board.pointerUp(input({ clientX: 100, clientY: 100, time: MOVES }));
    board.destroy();
    return ms / MOVES;
  });
  return rounds.sort((a, b) => a - b)[2];
}
const block = Array.from({ length: 100 }, (_, i) => `${(i % 10) + 100 * Math.floor(i / 10)}`);
for (const [name, options] of Object.entries({
  'pan': { hit: { kind: 'empty' }, button: 1 },
  'drag 1': { hit: { kind: 'element', id: '0' } },
  'drag 100': { hit: { kind: 'element', id: '0' }, selected: block },
}))
  console.log(`10,000 elements, ${name}: ${(perMove(options) * 1000).toFixed(1)} µs a move`);

for (const name of ['core', 'dom', 'react', 'vue']) {
  const { output } = (await build({ configFile: false, logLevel: 'error', build: { write: false, minify: true, lib: { entry: path.join(import.meta.dirname, `../packages/${name}/dist/index.js`), formats: ['es'] }, rolldownOptions: { external: [/^zboard-core/, /^react/, 'vue'] } } }))[0];
  console.log(`${name}: ${(gzipSync(output.map((o) => o.code ?? '').join('')).length / 1024).toFixed(1)} kB minified and gzipped`);
}

// How many cards React renders during a drag of 150 moves in the moodboard.
const { url, close } = await serveExample();
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.goto(`${url}/moodboard.html`);
await page.locator('[data-element-id="stove"]').waitFor();
await page.waitForTimeout(500);
const { x, y } = await center(page.locator('[data-element-id="light"]'));
await page.mouse.move(x, y);
await page.mouse.down();
await page.mouse.move(x + 10, y);
const before = await page.evaluate(() => window.renders);
for (let i = 1; i <= 150; i++) await page.mouse.move(x - i * 2, y + i);
const during = (await page.evaluate(() => window.renders)) - before;
await page.mouse.up();
console.log(`a drag of 150 moves with ${await page.locator('[data-element-id]').count()} cards on the page: ${during} card renders`);
await browser.close();
close();
