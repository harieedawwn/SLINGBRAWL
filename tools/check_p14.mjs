#!/usr/bin/env node
/* check_p14.mjs — P14 text checks. node tools/check_p14.mjs http://localhost:4173/SLINGBRAWL/ [--shots dir]
 * 1) title screen button count (<= 20)  2) 1280x720 team-HP vs graffiti box  3) 740x360 top HUD one line + "Đã hạ"
 * 4) WebGL disabled -> help panel with reload button. Exit 1 on any failure. */
import { createRequire } from 'module';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
async function pw() { try { return await import('playwright'); } catch {} const r = execSync('npm root -g').toString().trim(); return createRequire(path.join(r, 'x.js'))('playwright'); }
const { chromium } = await pw();
const url = (process.argv[2] ?? 'http://localhost:4173/SLINGBRAWL/') + '?qa';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });

async function open(w, h, mobile) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript(() => localStorage.setItem('sb.tutorial', 'true'));
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url); await page.waitForSelector('#btn-play, #btn-continue', { timeout: 15000 }); await page.waitForTimeout(1500);
  return { ctx, page, errs };
}
async function startRun(page) {
  await page.click('#btn-play, #btn-continue'); await page.click('#btn-start'); await page.waitForSelector('.hud:not(.off)', { timeout: 10000 }); await page.waitForTimeout(1500);
}

// 1) title button count
{
  const { ctx, page, errs } = await open(1280, 720, false);
  const n = await page.evaluate(() => document.querySelectorAll('button').length);
  console.log(`title buttons: ${n}`);
  check(n <= 20, `title screen has <= 20 buttons (${n})`);
  check(errs.length === 0, `no page errors on title (${errs.join('; ')})`);
  // 2) HUD vs graffiti at 1280x720
  await startRun(page);
  if (shots) await page.screenshot({ path: path.join(shots, 'hud-1280.png') });
  const box = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    return { hp: r('.teamhp'), brand: r('.brand'), top: r('.band--top') };
  });
  console.log('1280 boxes', JSON.stringify(box));
  // graffiti sits on the back wall; the court fit leaves the top band clear when the HUD top band ends above the wall's text.
  const g = await page.evaluate(() => window.__graffitiBox ? window.__graffitiBox() : null);
  console.log('graffiti box', JSON.stringify(g));
  check(!!g && !!box.hp, 'graffiti + HP boxes measurable');
  if (g && box.hp) check(box.hp.y + box.hp.h <= g.y || box.hp.y >= g.y + g.h || box.hp.x + box.hp.w <= g.x || box.hp.x >= g.x + g.w, 'team HP does not overlap graffiti at 1280x720');
  await ctx.close();
}
// 3) 740x360
{
  const { ctx, page } = await open(740, 360, true);
  await startRun(page);
  if (shots) await page.screenshot({ path: path.join(shots, 'hud-740.png') });
  const r = await page.evaluate(() => {
    const top = document.querySelector('.band--top'); const kids = [...top.querySelectorAll('.chip, .ibtn')].map((e) => e.getBoundingClientRect());
    const ys = kids.map((b) => Math.round(b.y)); const hs = kids.map((b) => b.height);
    const txt = document.querySelector('.hud').innerText;
    const stats = document.querySelector('.stats')?.getBoundingClientRect();
    return { oneLine: Math.max(...ys) - Math.min(...ys) < 6, topH: top.getBoundingClientRect().height, hasKills: /Đã hạ/.test(txt), stats: stats && { w: stats.width, h: stats.height }, hint: document.querySelector('.hint')?.getBoundingClientRect().height };
  });
  console.log('740x360', JSON.stringify(r));
  check(r.oneLine, 'top HUD chips on one line at 740x360');
  check(r.hasKills, 'top/bottom HUD keeps "Đã hạ" at 740x360');
  await ctx.close();
}
// 4) WebGL disabled
{
  const ctx = await browser.newContext({ viewport: { width: 740, height: 360 } });
  await ctx.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); };
  });
  const page = await ctx.newPage();
  await page.goto(url); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({ panel: !!document.querySelector('.gpu-fail'), btn: document.querySelector('.gpu-fail button')?.textContent, text: document.querySelector('.gpu-fail')?.innerText }));
  console.log('webgl-off', JSON.stringify(r));
  check(r.panel && /Tải lại/.test(r.btn ?? '') && /Tăng tốc phần cứng/.test(r.text ?? ''), 'WebGL disabled shows help panel with reload button');
  await ctx.close();
}
await browser.close();
process.exit(fails.length ? 1 : 0);
