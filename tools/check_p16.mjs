// P16: hero select shows 8 cards in 2 rows with a summary card, nothing overflows. Usage: node tools/check_p16.mjs <url> [--out dir]
import { createRequire } from 'module';
import { execSync } from 'child_process';
import path from 'path';
import { mkdirSync } from 'node:fs';
async function pw() { try { return await import('playwright'); } catch {} const r = execSync('npm root -g').toString().trim(); return createRequire(path.join(r, 'x.js'))('playwright'); }
const { chromium } = await pw();
const url = (process.argv[2] ?? 'http://localhost:4173/SLINGBRAWL/') + '?qa';
const oi = process.argv.indexOf('--out'); const out = oi > 0 ? process.argv[oi + 1] : null;
if (out) mkdirSync(out, { recursive: true });
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
for (const [w, h] of [[740, 360], [1280, 720], [640, 360]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => localStorage.setItem('sb.tutorial', 'true'));
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url); await page.waitForSelector('#btn-play, #btn-continue', { timeout: 15000 }); await page.waitForTimeout(800);
  await page.click('#btn-play, #btn-continue'); await page.waitForSelector('#btn-heroes', { timeout: 10000 });
  await page.click('#btn-heroes'); await page.waitForSelector('.rcell'); await page.waitForTimeout(300);
  await page.click('.rcell:nth-child(5)'); // focus a hero with a long kit text
  const m = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('.rcell')];
    const rows = new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top)));
    const card = document.querySelector('.hcard'); const grid = document.querySelector('.roster');
    const over = (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    const cellsOut = cells.filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1; }).length;
    return { n: cells.length, rows: rows.size, cardOver: over(card), gridOver: over(grid), cardText: card.textContent, cellsOut, docOver: document.documentElement.scrollHeight > innerHeight + 1, minH: Math.min(...cells.map((c) => c.getBoundingClientRect().height)) };
  });
  const tag = `${w}x${h}`;
  check(m.n === 8 && m.rows === 2, `${tag}: 8 cards in 2 rows (n=${m.n}, rows=${m.rows})`);
  check(!m.cardOver && !m.gridOver && !m.docOver && m.cellsOut === 0, `${tag}: no overflow (card ${m.cardOver}, grid ${m.gridOver}, doc ${m.docOver}, out ${m.cellsOut})`);
  check(/Máu/.test(m.cardText) && /Bắn/.test(m.cardText) && /Đụng/.test(m.cardText) && /Điểm yếu/.test(m.cardText), `${tag}: summary card has HP, Bắn, Đụng, Điểm yếu`);
  check(m.minH >= 40, `${tag}: card height >= 40px (${Math.round(m.minH)})`);
  check(errs.length === 0, `${tag}: no page errors ${errs.join('|')}`);
  if (out) await page.screenshot({ path: `${out}/p16_${tag}.png` });
  await ctx.close();
}
await browser.close();
process.exit(fails.length ? 1 : 0);
