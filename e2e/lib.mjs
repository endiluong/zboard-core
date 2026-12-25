// What the browser check needs: a browser, a mouse drag, and PASS or FAIL lines.
//   PW_CHANNEL=chromium|chrome|msedge     which browser (default: chromium, from npx playwright-core install chromium)
//   PW_BROWSER=<path>                     or this browser file
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

let fails = 0;
export function check(ok, name, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && extra ? ` (${extra})` : ''}`);
  if (!ok) fails++;
}
export const done = () => {
  console.log(`FAILS=${fails}`);
  process.exitCode = fails ? 1 : 0;
};

export const launch = () => chromium.launch({ ...(process.env.PW_BROWSER ? { executablePath: process.env.PW_BROWSER } : { channel: process.env.PW_CHANNEL || 'chromium' }), headless: !process.env.HEADED });

export async function drag(page, from, to, steps = 12) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
  await page.mouse.up();
}

export async function center(locator) {
  locator = await locator;
  const b = await locator.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
/** Serves the built example (npm run build -w example), or the folder in EXAMPLE_DIR. */
export async function serveExample(dir = process.env.EXAMPLE_DIR || path.join(import.meta.dirname, '../example/dist')) {
  const server = http.createServer((req, res) => {
    const f = path.join(dir, path.normalize(new URL(req.url, 'http://x').pathname));
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ready) => server.listen(0, ready));
  return { url: `http://localhost:${server.address().port}`, close: () => server.close() };
}
