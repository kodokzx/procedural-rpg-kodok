// Drive the game headless (software GL, small window): node tools/kodok/play.mjs <out-prefix> [steps...]
// A step is click:<text>, key:<Key>:<ms>, wait:<ms>, shot:<name>, text
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')); }
const [prefix, ...steps] = process.argv.slice(2);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +(process.env.W || 640), height: +(process.env.H || 400) } });
p.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 400)));
p.setDefaultTimeout(180000);
await p.goto(process.env.URL || 'http://localhost:5175/', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.waitForTimeout(30000);
for (const s of steps) {
  const [k, a, c] = s.split(':');
  if (k === 'js') { console.log('js ->', JSON.stringify(await p.evaluate(s.slice(3)))); continue; }
  if (k === 'click') await p.getByText(a, { exact: false }).first().click({ timeout: 180000 });
  else if (k === 'button') await p.getByRole('button', { name: a, exact: true }).first().click({ timeout: 180000 });
  else if (k === 'wheel') { await p.mouse.move(+(process.env.W || 640) / 2, +(process.env.H || 400) / 2); await p.mouse.wheel(0, +a); }
  else if (k === 'key') { await p.keyboard.down(a); await p.waitForTimeout(+c); await p.keyboard.up(a); }
  else if (k === 'mouse') await p.mouse.click(+a, +c);
  else if (k === 'wait') await p.waitForTimeout(+a);
  else if (k === 'shot') await p.screenshot({ path: `${prefix}${a}.png`, timeout: 180000 });
  else if (k === 'text') console.log((await p.evaluate(() => document.body.innerText)).slice(0, 1500));
  console.log('done', s);
}
await b.close();
