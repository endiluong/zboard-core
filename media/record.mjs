// Records the moving picture at the top of the README: the moodboard example, moved by real mouse and wheel events, one
// step for every frame. Needs ffmpeg.
//   npm run build -w example && node media/record.mjs [folder for the frames]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, serveExample } from '../e2e/lib.mjs';

const FPS = 20;
const SIZE = { width: 1000, height: 560 };
const frames = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'zboard-core-frames-'));
fs.mkdirSync(frames, { recursive: true });
const { url, close } = await serveExample();
const browser = await launch();
const page = await browser.newPage({ viewport: SIZE });
await page.goto(`${url}/moodboard.html`);
await page.locator('[data-element-id="stove"]').waitFor();
await page.waitForTimeout(800);
// A screenshot has no mouse pointer in it.
await page.evaluate(() => {
  const at = document.body.appendChild(document.createElement('div'));
  at.style.cssText = 'position:fixed;left:0;top:0;z-index:9;pointer-events:none;filter:drop-shadow(0 1px 2px #0006)';
  at.innerHTML = '<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2v19l5-4.5 3.5 7.5 3.5-1.6L10.500 15H17z" fill="#111" stroke="#fff" stroke-width="1.6"/></svg>';
  addEventListener('pointermove', (e) => (at.style.transform = `translate(${e.clientX - 2}px, ${e.clientY - 2}px)`), true);
});

let count = 0;
let mouse = { x: 560, y: 520 };
const shot = () => page.screenshot({ path: path.join(frames, `${String(count++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 });
const ease = (t) => t * t * (3 - 2 * t);
const wait = async (n) => {
  for (let i = 0; i < n; i++) await shot();
};
async function move(to, n) {
  const from = mouse;
  for (let i = 1; i <= n; i++) {
    mouse = { x: from.x + (to.x - from.x) * ease(i / n), y: from.y + (to.y - from.y) * ease(i / n) };
    await page.mouse.move(mouse.x, mouse.y);
    await shot();
  }
}
async function pull(to, n) {
  await page.mouse.down();
  await move(to, n);
  await page.mouse.up();
  await wait(4);
}
/** A place in a card, from 0 to 1. */
async function on(id, across = 0.5, down = 0.5) {
  const { x, y, width, height } = await page.locator(`[data-element-id="${id}"]`).boundingBox();
  return { x: x + width * across, y: y + height * down };
}
const handle = async (id, name) => {
  const { x, y, width, height } = await page.locator(`[data-element-id="${id}"] [data-handle="${name}"]`).boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
};
/** Every step zooms by the same factor, until the button says it is enough. */
async function zoom(delta, enough) {
  const percent = page.locator('.bar button').first();
  await page.keyboard.down('Control');
  while (!enough(parseInt(await percent.innerText()))) {
    await page.mouse.wheel(0, delta);
    await shot();
  }
  await page.keyboard.up('Control');
}

await page.mouse.move(mouse.x, mouse.y);
await wait(8);
// Drag one card.
await move(await on('light'), 10);
await pull({ x: 695, y: 512 }, 18);
// Pull a line from it to another.
await move(await handle('light', 'connect'), 6);
await pull(await on('words', 0.7), 14);
// Select an area and move what is in it: the line follows. Then take it back.
await move({ x: 785, y: 45 }, 12);
await pull({ x: 600, y: 500 }, 14);
await move(await on('woods', 0.5, 0.4), 7);
await pull({ x: mouse.x + 70, y: mouse.y - 45 }, 14);
await move({ x: 152, y: 526 }, 14);
await page.mouse.down();
await page.mouse.up();
await wait(8);
// Make a picture smaller.
await move(await on('lake'), 9);
await page.mouse.down();
await page.mouse.up();
await wait(2);
await move(await handle('lake', 'resize'), 7);
await pull({ x: mouse.x - 70, y: mouse.y }, 12);
// Out to the whole canvas, and back in somewhere else.
await move({ x: 500, y: 280 }, 10);
await zoom(50, (now) => now <= 14);
await wait(8);
await move({ x: 500, y: 176 }, 8);
await zoom(-50, (now) => now >= 82);
await wait(16);
await browser.close();
close();

const out = path.join(import.meta.dirname, 'moodboard.gif');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, '%04d.jpg'), '-vf', 'scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', out], { stdio: 'inherit' });
console.log(`${count} frames, ${count / FPS} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB: ${out}`);
