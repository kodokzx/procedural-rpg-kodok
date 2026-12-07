// Screenshot a page from the running dev server: node tools/kodok/shot.mjs <url> <out.png> [w h wait]
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')); }
const [url, out, w = '1200', h = '420', wait = '1500'] = process.argv.slice(2);
const b = await pw.chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.waitForTimeout(+wait);
await p.screenshot({ path: out, timeout: 180000 });
await b.close();
