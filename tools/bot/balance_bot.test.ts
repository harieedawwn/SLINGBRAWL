/**
 * Headless balance bot (P12). Not part of `npm test`; run with:
 *   npx vitest run --config tools/bot/vitest.config.ts
 * Env: BOT_RUNS (per biome × style, default 12), BOT_OUT (markdown report path), BOT_MODE=chaos (Hỗn Loạn rules).
 * Plays real-time runs through the core only: think → aim in slow-mo → launch, draft a random relic, heal at the rest stop.
 * Real seconds are counted (what the player feels), including draft reading time.
 */
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { getData } from '../../src/data';
import { createGame, Rng, type Game } from '../../src/core/sim';
import type { Body } from '../../src/core/sim';

type Style = 'random' | 'greedy' | 'human';
const DT = 1 / 60;
const DRAFT_READ = 7; // real seconds a player spends on the relic cards
const REST_READ = 6;
const MAX_REAL = 60 * 40;

interface Result { style: Style; won: boolean; deathWave: number; total: number; waves: number[]; hpLeft: number; bestChain: number; shots: number }

const data = getData();

function targetScore(g: Game, hero: Body, style: Style): number {
  let m = -Infinity;
  for (const f of g.world.bodies) if (f.kind !== 'hero') m = Math.max(m, scoreFoe(g, hero, f, style));
  return m;
}

function scoreFoe(g: Game, hero: Body, f: Body, style: Style): number {
  const ai = g.combat?.aiSnap(f);
  const d = Math.hypot(f.x - hero.x, f.z - hero.z);
  let s = -d * 0.6 - f.hp / 40;
  if (ai?.state === 'windup') s += 6;
  if (ai?.state === 'recover' || ai?.state === 'stun') s += 2;
  if (f.kind === 'boss') s += 1;
  if (style === 'human' && ai && ai.shield > 0 && ai.state !== 'stun') {
    const fl = Math.hypot(ai.fx, ai.fz) || 1;
    if ((ai.fx * (hero.x - f.x) + ai.fz * (hero.z - f.z)) / (fl * (d || 1)) >= Math.cos((ai.shield / 2) * Math.PI / 180)) s -= 8;
  }
  return s;
}

function pickTarget(g: Game, hero: Body, style: Style, r: Rng): { dx: number; dz: number; power: number } {
  if (style === 'random') {
    const a = r.range(0, Math.PI * 2);
    return { dx: Math.cos(a), dz: Math.sin(a), power: r.range(0.4, 1) };
  }
  const foes = g.world.bodies.filter((b) => b.kind !== 'hero');
  let best: Body | undefined; let bestScore = -Infinity;
  for (const f of foes) {
    const s = scoreFoe(g, hero, f, style);
    if (s > bestScore) { bestScore = s; best = f; }
  }
  if (!best) return { dx: -hero.x, dz: -hero.z || 0.1, power: 0.5 };
  let dx = best.x - hero.x; let dz = best.z - hero.z;
  const d = Math.hypot(dx, dz);
  // Human: aim error and sometimes a chain try through an ally near the line.
  if (style === 'human') {
    const allies = g.world.bodies.filter((b) => b.kind === 'hero' && b !== hero);
    for (const a of allies) {
      const ax = a.x - hero.x; const az = a.z - hero.z; const ad = Math.hypot(ax, az);
      if (ad < d && (ax * dx + az * dz) / (ad * d) > 0.8 && r.next() < 0.5) { dx = ax; dz = az; break; }
    }
    const err = r.range(-1, 1) * 0.14;
    const c = Math.cos(err); const s = Math.sin(err);
    [dx, dz] = [dx * c - dz * s, dx * s + dz * c];
  }
  return { dx, dz, power: Math.min(1, 0.45 + d / 14 + (style === 'human' ? r.range(-0.1, 0.1) : 0.1)) };
}

/** One full run: every biome of `balance.run.biomes` in order, as the real game plays it. */
function play(style: Style, seed: number): Result {
  const g = createGame(data, seed, { combat: true, run: true });
  const run = g.run!;
  if (process.env.BOT_MODE === 'chaos') { run.setMode('chaos'); g.reset(); }
  const r = new Rng(seed * 31 + 7);
  let real = 0; let hpAtEnd = 1; let waveStart = 0; const waves: number[] = []; let lastWave = run.waveNo; let shots = 0;
  let think = r.range(0.4, 1.0); let aim = -1; let chosen: Body | undefined; let read = -1;
  const thinkRange = style === 'human' ? [0.6, 1.6] : [0.3, 0.8];
  while (!run.over && real < MAX_REAL) {
    if (run.phase === 'draft' || run.phase === 'rest') {
      if (read < 0) { read = run.phase === 'draft' ? DRAFT_READ : REST_READ; g.setAiming(false); aim = -1; }
      read -= DT; real += DT;
      if (read <= 0) {
        read = -1;
        if (run.phase === 'draft') run.pick(run.offers[r.int(run.offers.length)]!);
        else { hpAtEnd = g.team.hp / g.team.max; run.restHeal(); }
      }
      continue;
    }
    if (run.waveNo !== lastWave) { waves.push(real - waveStart); waveStart = real; lastWave = run.waveNo; }
    if (run.phase === 'fight') {
      const idle = g.world.bodies.filter((b) => b.kind === 'hero' && b.shotId === 0 && Math.hypot(b.vx, b.vz) < 1);
      const waitShot = style !== 'random' && g.shotActive && g.charges < 3;
      if (aim >= 0) {
        aim -= DT;
        if (aim <= 0 || !chosen || chosen.shotId !== 0) {
          if (chosen && chosen.shotId === 0 && g.charges >= 1) {
            const t = pickTarget(g, chosen, style, r);
            if (g.launch(chosen.defId, t.dx, t.dz, t.power)) shots++;
          }
          g.setAiming(false); aim = -1; think = r.range(thinkRange[0]!, thinkRange[1]!);
        }
      } else if (g.charges >= 1 && idle.length && !waitShot) {
        think -= DT;
        if (think <= 0) {
          chosen = style === 'random' ? idle[r.int(idle.length)] : idle.reduce((a, b) => (targetScore(g, a, style) >= targetScore(g, b, style) ? a : b));
          g.select(chosen!.defId); g.setAiming(true);
          aim = style === 'human' ? r.range(0.5, 1.4) : 0.4;
        }
      }
    }
    if (process.env.BOT_DIAG && real - waveStart > 90 && Math.abs((real - waveStart) % 30) < DT) console.error('DIAG', style, seed, run.waveNo, g.world.bodies.filter((b) => b.kind !== 'hero').map((b) => `${b.defId}:${b.hp}@${b.x.toFixed(1)},${b.z.toFixed(1)}:${g.combat?.aiSnap(b)?.state}`).join(' '));
    g.step(DT); real += DT;
  }
  if (run.phase === 'won') waves.push(real - waveStart - REST_READ);
  return {
    style, won: run.phase === 'won', deathWave: run.phase === 'lost' ? run.wavesDone + 1 : 0, total: real,
    waves, hpLeft: hpAtEnd, bestChain: run.stats.bestChain, shots,
  };
}

const med = (a: number[]): number => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2) : 0; };
const f1 = (x: number): string => x.toFixed(1);

it('balance bot', () => {
  const N = Number(process.env.BOT_RUNS ?? 12);
  const nb = data.balance.run.biomes.length; const wpb = data.balance.run.wavesPerBiome;
  const out: string[] = [];
  for (const style of ['random', 'greedy', 'human'] as Style[]) {
    const res: Result[] = [];
    for (let i = 0; i < N; i++) res.push(play(style, 1000 + i));
    const won = res.filter((x) => x.won);
    const deaths: Record<number, number> = {};
    for (const x of res) if (x.deathWave) deaths[x.deathWave] = (deaths[x.deathWave] ?? 0) + 1;
    // median seconds spent in each biome (5 waves, drafts and rest stop included), over the runs that got that far
    const perBiome = Array.from({ length: nb }, (_, b) => f1(med(res.map((x) => x.waves.slice(b * wpb, (b + 1) * wpb)).filter((w) => w.length === wpb).map((w) => w.reduce((a, v) => a + v, 0)))));
    out.push(`| ${style} | ${won.length}/${N} | ${f1(med(won.map((x) => x.total)) / 60)} | ${f1(med(res.map((x) => x.total)) / 60)} | ${perBiome.join(' / ')} | ${JSON.stringify(deaths)} | ${Math.round(med(won.map((x) => x.hpLeft)) * 100)}% | ${med(res.map((x) => x.bestChain))} | ${med(res.map((x) => x.shots))} |`);
  }
  const report = [
    '| Bot | Wins | Median min (wins) | Median min (all) | Median s per biome (1/2/3) | Deaths by wave (1–15) | HP left at last rest (wins) | Best chain | Shots |',
    '|---|---|---|---|---|---|---|---|---|',
    ...out,
  ].join('\n');
  console.log('\n' + report);
  if (process.env.BOT_OUT) writeFileSync(process.env.BOT_OUT, report + '\n');
}, 3_600_000);
