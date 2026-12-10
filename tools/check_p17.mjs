// P17: draft screen with 3 and 4 relic cards (stacks, synergy tag, icons) at phone and desktop size, no overflow.
// Usage: node tools/check_p17.mjs <url> [--out dir]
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
const OFFERS = ['thunder_bird', 'shield_burst', 'heavy_body', 'treasure'];
for (const [w, h] of [[740, 360], [1280, 720], [640, 360]]) {
  for (const n of [3, 4]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => localStorage.setItem('sb.tutorial', 'true'));
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(url); await page.waitForSelector('#btn-play, #btn-continue', { timeout: 15000 }); await page.waitForTimeout(600);
    await page.evaluate((n) => { window.__n = n; }, n);
    await page.evaluate((offers) => {
      const sb = window.__sb; sb.start();
      const run = sb.game.run; const n = window.__n;
      run.chaos = n === 4; run.engine.cap = 99;
      run.engine.add('stud'); run.engine.add('stud'); run.engine.add('chain_lightning');
      run.offers = offers.slice(0, n); run.phase = 'draft'; run.freeRerolls = n === 4 ? 1 : 0; run.bump();
    }, OFFERS);
    await page.waitForSelector('.rcard', { timeout: 8000 }); await page.waitForTimeout(700);
    const m = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.cards .rcard')];
      const draft = document.querySelector('.draft'); const grid = document.querySelector('.cards');
      const over = (el) => el.scrollWidth > el.clientWidth + 1;
      const cardOver = cards.filter((c) => c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1).length;
      const out = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).length;
      const icons = cards.every((c) => c.querySelector('.ricon') && c.querySelector('.ricon').innerHTML.length > 10);
      return { n: cards.length, cardOver, out, icons, draftOverX: over(draft), gridOverX: over(grid), docOverX: document.documentElement.scrollWidth > innerWidth + 1,
        scrollY: draft.scrollHeight > draft.clientHeight + 1, minH: Math.min(...cards.map((c) => c.getBoundingClientRect().height)), bold: cards.every((c) => c.querySelector('.rcard__desc b')),
        syn: cards.some((c) => c.querySelector('.rcard__syn')), stack: !!document.querySelector('.rcard__stack') || !!document.querySelector('.owned__n') };
    });
    const tag = `${w}x${h} ${n} cards`;
    check(m.n === n, `${tag}: ${m.n} cards shown`);
    check(m.cardOver === 0 && m.out === 0 && !m.draftOverX && !m.gridOverX && !m.docOverX, `${tag}: no horizontal overflow (cards ${m.cardOver}, out ${m.out})`);
    check(m.icons && m.bold, `${tag}: icon + bold numbers on every card`);
    check(m.minH >= 44, `${tag}: card height >= 44px (${Math.round(m.minH)})`);
    check(m.stack, `${tag}: stack badge shown`);
    check(errs.length === 0, `${tag}: no console errors ${errs.slice(0, 2).join('|')}`);
    if (out) await page.screenshot({ path: `${out}/p17_${w}x${h}_${n}.png` });
    await ctx.close();
  }
}
await browser.close();
process.exit(fails.length ? 1 : 0);
