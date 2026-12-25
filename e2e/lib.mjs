// What the browser check needs: a browser, a mouse drag, and PASS or FAIL lines.
//   PW_CHANNEL=chromium|chrome|msedge     which browser (default: chromium, from npx playwright-core install chromium)
//   PW_BROWSER=<path>                     or this browser file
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
