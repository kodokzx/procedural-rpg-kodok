// Watch a page on the real GPU for a while: node tools/kodok/gpu.mjs <url> <seconds> <out.png>
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')); }
const [url, secs = '40', out = 'tools/kodok/gpu.png'] = process.argv.slice(2);
const b = await pw.chromium.launch({ headless: false, args: ['--window-size=1280,800'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const t0 = Date.now();
const T = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
let n = 0;
p.on('console', (m) => { if (n++ < 12) console.log(T(), '[' + m.type() + ']', m.text().slice(0, 200)); });
p.on('pageerror', (e) => { if (n++ < 12) console.log(T(), '[pageerror]', String(e).slice(0, 200)); });
p.on('framenavigated', (f) => { if (f === p.mainFrame()) console.log(T(), 'navigated', f.url()); });
await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.waitForTimeout(+secs * 1000);
for (let i = 0; i < 3; i++) {
  try {
    console.log(T(), 'state', JSON.stringify(await p.evaluate(() => new Promise((ok) => {
      const g = window.__game, r = g && g.renderer;
      let k = 0; const s = performance.now();
      const f = () => { k++; if (performance.now() - s < 3000) requestAnimationFrame(f); else ok({ fps: +(k / 3).toFixed(1), lost: r ? r.gl.isContextLost() : null, quality: r && r.quality, scale: r && +r.scale.toFixed(2), lite: localStorage.getItem('brushwild:lite') }); };
      requestAnimationFrame(f);
    }))));
    break;
  } catch (e) { console.log(T(), 'retry', String(e).slice(0, 80)); await p.waitForTimeout(8000); }
}
await p.screenshot({ path: out, timeout: 60000 }).catch((e) => console.log('shot failed', String(e).slice(0, 80)));
await b.close();
