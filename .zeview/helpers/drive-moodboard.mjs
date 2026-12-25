#!/usr/bin/env node
// Drives the moodboard example like a user, with screenshots: drag, a line between two cards, a selection box, undo,
// resize, and zoom out. Prints PASS or FAIL lines and FAILS=<n>.
//   ZB_URL=http://127.0.0.1:<port> OUT=<folder> node .zeview/helpers/drive-moodboard.mjs
import fs from 'node:fs';
import path from 'node:path';
import { center, check, done, drag, launch, sleep } from '../../e2e/lib.mjs';

const { ZB_URL, OUT } = process.env;
if (!ZB_URL || !OUT) throw new Error('Set ZB_URL and OUT');
fs.mkdirSync(OUT, { recursive: true });
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${ZB_URL}/moodboard.html`);
const card = (id) => page.locator(`[data-element-id="${id}"]`);
const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });
const near = (a, b) => Math.abs(a - b) < 2;
await card('stove').waitFor();
await sleep(500); // it moves to the board in the middle once the cards are measured
await shot('1-start');

const start = await center(card('light'));
await drag(page, start, { x: start.x - 60, y: start.y + 480 });
await sleep(100);
const dropped = await center(card('light'));
check(near(dropped.x, start.x - 60) && near(dropped.y, start.y + 480), 'a dragged card stays where it is dropped', JSON.stringify({ start, dropped }));

await drag(page, await center(page.locator('[data-element-id="light"] [data-handle="connect"]')), await center(card('stove')));
await sleep(100);
check((await page.locator('.lines path').count()) === 1, 'a line pulled to another card stays');
await shot('2-dragged-and-connected');

const woods = await card('woods').boundingBox();
await drag(page, { x: woods.x + woods.width + 12, y: woods.y - 20 }, { x: woods.x + 20, y: woods.y + woods.height + 60 });
await sleep(100);
const picked = await page.locator('.card[data-selected]').evaluateAll((all) => all.map((n) => n.dataset.elementId).sort().join());
check(picked === 'cloth,woods', 'a box selects what it touches', picked);
await drag(page, await center(card('woods')), { x: woods.x + woods.width / 2 + 50, y: woods.y + woods.height / 2 + 30 });
await sleep(100);
await shot('3-group-moved');
await page.locator('button', { hasText: 'Undo' }).click();
await sleep(100);
check(near((await card('woods').boundingBox()).x, woods.x), 'undo puts the group back');

const lake = await card('lake').boundingBox();
await page.mouse.click(lake.x + 40, lake.y + 40);
const handle = await center(page.locator('[data-element-id="lake"] [data-handle="resize"]'));
await drag(page, handle, { x: handle.x - 60, y: handle.y });
await sleep(100);
check(near((await card('lake').boundingBox()).width, lake.width - 60), 'its right side makes a picture smaller');
await shot('4-resized');

await page.locator('button', { hasText: 'Fit' }).click();
await sleep(500);
await shot('5-all');
const small = await card('stove').boundingBox();
check(small.width < 60, 'Fit shows the whole canvas', String(small.width));
check(!errors.length, 'no errors on the page', errors.join(' | '));
await browser.close();
done();
