// Real-GPU check in a visible Chrome window: node tools/kodok/perf.mjs <url> <out.png>
// Prints console errors, the GL renderer, frames per second on the title and after starting a journey.
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')); }
const [url, out] = process.argv.slice(2);
// a kept profile (PROFILE=dir) shows what a second visit costs, with Chrome's shader cache warm
const b = process.env.PROFILE ? await pw.chromium.launchPersistentContext(process.env.PROFILE, { headless: false, channel: process.env.CHANNEL || undefined, viewport: { width: 1280, height: 720 } }) : await pw.chromium.launch({ headless: false, channel: process.env.CHANNEL || undefined, args: ['--window-size=1280,800'] });
const p = await b.newPage(process.env.PROFILE ? undefined : { viewport: { width: 1280, height: 720 } });
let errs = 0;
p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && errs++ < 6) console.log('[' + m.type() + ']', m.text().slice(0, 300)); });
p.on('pageerror', (e) => { if (errs++ < 6) console.log('[pageerror]', String(e).slice(0, 300)); });
p.setDefaultTimeout(120000);
await p.goto(url, { waitUntil: 'domcontentloaded' });
// wait for the world shader (first visit on Intel graphics: tens of seconds)
const t0 = Date.now();
await p.waitForFunction(() => window.__game && window.__game.renderer.worldReady, null, { timeout: 200000, polling: 250 });
console.log('land shown after', ((Date.now() - t0) / 1000).toFixed(1), 's');
await p.waitForTimeout(2500);
await p.screenshot({ path: out.replace('.png', '_early.png') });
await p.waitForFunction(() => window.__game && window.__game.renderer.fullReady, null, { timeout: 200000, polling: 500 }).catch(async (e) => { console.log('NOT READY', String(e).slice(0, 80)); console.log('state', await p.evaluate(() => { const r = window.__game && window.__game.renderer; return r ? { lost: r.gl.isContextLost(), ready: r.worldReady, q: r.quality, par: !!r.gl.getExtension('KHR_parallel_shader_compile') } : 'no game'; }).catch((x) => String(x).slice(0, 80))); });
console.log('full world after', ((Date.now() - t0) / 1000).toFixed(1), 's');
await p.waitForTimeout(4000);
const fps = () => p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else ok(+(n / 4).toFixed(1)); }; requestAnimationFrame(f); }));
console.log('ua:', await p.evaluate(() => navigator.userAgent.match(/(Chrome|Edg)\/[\d.]+/g)));
console.log('renderer:', await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'none'; }));
console.log('title fps:', await fps());
try {
  await p.getByText('Begin a journey').first().click();
  await p.waitForTimeout(2000);
  await p.getByRole('button', { name: 'Begin', exact: true }).first().click();
  await p.waitForTimeout(12000);
  console.log('play fps:', await fps());
  console.log('scale:', await p.evaluate(() => { const g = window.__game; const r = g && (g.renderer || g.r); return r ? { scale: r.scale, quality: r.quality, lost: r.gl.isContextLost() } : Object.keys(g || {}).slice(0, 20); }));
} catch (e) { console.log('start failed', String(e).slice(0, 200)); }
await p.screenshot({ path: out });
await b.close();
