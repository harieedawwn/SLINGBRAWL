// P19: per-hero draw calls + a hero lineup sheet (front + 3/4 at Cao, plus aiming face close-ups).
// Needs `npm run dev` running. Usage: node tools/check_p19.mjs [http://localhost:5173/SLINGBRAWL/] [--out dir]
import { createRequire } from 'module';
import { execSync } from 'child_process';
import path from 'path';
import { mkdirSync, writeFileSync } from 'node:fs';
async function pw() { try { return await import('playwright'); } catch {} const r = execSync('npm root -g').toString().trim(); return createRequire(path.join(r, 'x.js'))('playwright'); }
const { chromium } = await pw();
const url = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://localhost:5173/SLINGBRAWL/';
const oi = process.argv.indexOf('--out'); const out = oi > 0 ? process.argv[oi + 1] : null;
if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(url + 'index.html?qa');
await page.waitForTimeout(500);
const res = await page.evaluate(async (base) => (await import(base + 'tools/p19_lab.ts')).run(), url);
console.log('hero draw calls', JSON.stringify(res.calls));
console.log('enemy draw calls', JSON.stringify(res.enemyCalls));
if (out) writeFileSync(`${out}/p19_heroes.png`, Buffer.from(res.png.split(',')[1], 'base64'));
console.log(errs.length ? `FAIL page errors: ${errs.join(' | ')}` : 'PASS no page errors');
await browser.close();
