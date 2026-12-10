// P20: scripted flow (menu -> Chơi Thường 4 launches -> overdraft -> Hỗn Loạn -> draft -> hero select). Fails on any console error.
// Usage: node tools/check_p20.mjs <url>
import { createRequire } from 'module';
import { execSync } from 'child_process';
import path from 'path';
async function pw() { try { return await import('playwright'); } catch {} const r = execSync('npm root -g').toString().trim(); return createRequire(path.join(r, 'x.js'))('playwright'); }
const { chromium } = await pw();
const url = (process.argv[2] ?? 'http://localhost:4173/SLINGBRAWL/') + '?qa';
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 740, height: 360 } });
await ctx.addInitScript(() => localStorage.setItem('sb.tutorial', 'true'));
const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(url); await page.waitForSelector('#btn-play, #btn-continue', { timeout: 15000 }); await page.waitForTimeout(600);
check(await page.evaluate(() => !document.querySelector('#btn-chaos, .daily')), 'title: no daily, no hidden hub buttons');
const launches = async (n) => page.evaluate(async (n) => {
  const g = window.__sb.game; const out = [];
  for (let i = 0; i < n; i++) {
    const id = g.snapshot().selected; const ok = g.launch(id, i % 2 ? 0.6 : -0.6, -1, 0.8);
    out.push({ ok, shots: g.snapshot().charges, over: g.snapshot().overdraft });
    for (let k = 0; k < 120; k++) g.step ? g.step(1 / 60) : null;
  }
  return out;
}, n);
// Chơi Thường wave 1
await page.evaluate(() => window.__sb.start()); await page.waitForTimeout(800);
const before = await page.evaluate(() => window.__sb.game.snapshot().charges);
const r1 = await launches(4);
check(before >= 9 && before <= 11, `normal wave budget 9-11 (${before})`);
check(r1.every((x) => x.ok) && r1[3].shots >= before - 4 && r1[3].shots <= before - 1, `4 launches spend shots (refunds allowed) (${JSON.stringify(r1.map((x) => x.shots))})`);
// overdraft: force budget 0
await page.evaluate(() => window.__sb.game.setBudget(0));
const hp0 = await page.evaluate(() => window.__sb.game.snapshot().team.hp);
const ov = await page.evaluate(() => { const g = window.__sb.game; const c = g.snapshot().overdraft; const ok = g.launch(g.snapshot().selected, 0, -1, 0.8); return { c, ok }; });
check(ov.c > 0 && ov.ok, `overdraft available at 0 shots, cost ${ov.c} HP`);
await page.waitForTimeout(300);
const hp1 = await page.evaluate(() => window.__sb.game.snapshot().team.hp);
check(hp1 < hp0, `overdraft cost real HP (${hp0} -> ${hp1})`);
// Hỗn Loạn wave 1
await page.evaluate(() => { const sb = window.__sb; sb.game.reset(); });
await page.reload(); await page.waitForSelector('#btn-play, #btn-continue', { timeout: 15000 }); await page.waitForTimeout(600);
await page.click('#btn-play, #btn-continue'); await page.waitForSelector('#btn-chaos', { timeout: 10000 });
await page.click('#btn-chaos'); await page.waitForTimeout(1500);
const chaos = await page.evaluate(() => ({ chaos: window.__sb.game.run?.chaos ?? null, hud: !!document.querySelector('.hud, #hud'), enemies: window.__sb.game.snapshot().enemies?.length ?? null }));
check(chaos.hud, `chaos: HUD mounted (enemies ${chaos.enemies})`);
// draft screen
await page.evaluate(() => { const run = window.__sb.game.run; if (!run) return; run.offers = ['thunder_bird', 'shield_burst', 'heavy_body', 'treasure']; run.phase = 'draft'; run.bump(); });
const draft = await page.waitForSelector('.rcard', { timeout: 8000 }).then(() => true).catch(() => false);
check(draft, 'draft screen shows relic cards');
// hero select
await page.reload(); await page.waitForSelector('#btn-play, #btn-continue', { timeout: 15000 }); await page.waitForTimeout(600);
await page.click('#btn-play, #btn-continue'); await page.waitForSelector('#btn-heroes', { timeout: 10000 });
await page.click('#btn-heroes'); await page.waitForSelector('.rcell');
check(await page.evaluate(() => document.querySelectorAll('.rcell').length === 8), 'hero select: 8 heroes');
check(errs.length === 0, `no console errors ${errs.slice(0, 3).join('|')}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
