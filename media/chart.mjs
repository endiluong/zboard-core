// Draws the chart in the README. The numbers are the owner's, from their iPad on 24 Dec 2026 (ZBoard's docs/perf-baseline.md):
// the frames of each 3-second test, one run each, as frames a second.
//   node media/chart.mjs
import path from 'node:path';
import { launch } from '../e2e/lib.mjs';

const TESTS = [
  ['Zoom out and back', 132, 181],
  ['Zoom while far out', 122, 181],
  ['Move while far out', 22, 122],
];
const W = 800;
const LEFT = 170;
const PER_FRAME = (W - LEFT - 90) / 60;
const rate = (frames) => Math.round(frames / 3);
const bar = (y, n, color) => {
  const w = n * PER_FRAME;
  return `<path d="M${LEFT} ${y}h${w - 4}a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h${4 - w}z" fill="${color}"/><text x="${LEFT + w + 8}" y="${y + 15}" class="value">${n}</text>`;
};
const rows = TESTS.map(([name, before, after], i) => {
  const y = 128 + i * 66;
  return `<text x="${LEFT - 14}" y="${y + 26}" text-anchor="end">${name}</text>${bar(y, rate(before), '#a3a3a3')}${bar(y + 22, rate(after), '#257de0')}`;
}).join('');
const full = LEFT + 60 * PER_FRAME;
const html = `<style>body{margin:0;background:#fff}svg{display:block;font:14px system-ui,sans-serif;fill:#191919}.quiet{fill:#666}.value{font-weight:600}</style>
<svg width="${W}" height="352" viewBox="0 0 ${W} 352">
  <text x="24" y="36" style="font-size:19px;font-weight:600">Screen updates per second on an iPad</text>
  <text x="24" y="59" class="quiet">ZBoard with 11,000 cards, before and after its rebuild on this engine. Higher is smoother.</text>
  <rect x="24" y="80" width="12" height="12" rx="3" fill="#a3a3a3"/><text x="42" y="91">Before</text>
  <rect x="104" y="80" width="12" height="12" rx="3" fill="#257de0"/><text x="122" y="91">After</text>
  <path d="M${LEFT} 118V318" stroke="#ddd"/>
  ${rows}
  <path d="M${full} 118V318" stroke="#666" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${full}" y="109" text-anchor="middle" class="quiet">60: every frame</text>
  <text x="24" y="341" class="quiet" style="font-size:12px">Safari 27, 60 Hz, one run each, 24 Dec 2026. 10,000 notes and 1,000 pictures.</text>
</svg>`;
const browser = await launch();
const page = await browser.newPage({ viewport: { width: W, height: 352 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.screenshot({ path: path.join(import.meta.dirname, 'ipad.png') });
await browser.close();
