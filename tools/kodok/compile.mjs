import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')); }
const b = await pw.chromium.launch(process.env.GPU ? { headless: false, args: process.env.ANGLE ? ['--use-angle=' + process.env.ANGLE] : [] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 1500)));
await p.goto('http://localhost:5175/tools/kodok/compile.html' + (process.env.ONLY ? '?only=' + process.env.ONLY : ''), { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.waitForFunction(() => document.title === 'done', null, { timeout: 400000 });
console.log(JSON.stringify(await p.evaluate(() => window.RESULT), null, 1));
await b.close();
