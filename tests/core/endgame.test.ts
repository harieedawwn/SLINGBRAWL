import { describe, expect, it } from 'vitest';
import { dailyScore, dailySpec, dateKey, emptyProfile, endlessHpMul, endlessUnlocked, memoryStore, Profile, PROFILE_KEY, readProfile, tierMods, tierSelectable } from '../../src/core/run';
import { Rng } from '../../src/core/sim';
import { data, newGame } from '../helpers';

const bal = data.balance;
const killAll = (g: ReturnType<typeof newGame>): void => { for (const b of g.world.bodies.filter((x) => x.kind !== 'hero')) g.skills.hurt(b, 99999, 'skill', 0, 0); };
function until(g: ReturnType<typeof newGame>, phase: string): void {
  const r = g.run!;
  for (let t = 0; t < 40 * 60 && r.phase !== phase; t++) { if (r.phase === 'fight') killAll(g); g.step(1 / 60); }
  expect(r.phase).toBe(phase);
}

describe('tiers', () => {
  it('are cumulative and tier 10 adds the big HP and telegraph cut', () => {
    expect(tierMods(bal, 0).enemyHpPct).toBe(0);
    expect(tierMods(bal, 1).enemyHpPct).toBe(20);
    expect(tierMods(bal, 2)).toMatchObject({ enemyHpPct: 20, extraEnemyPerWave: 1 });
    const t10 = tierMods(bal, 10);
    expect(t10).toMatchObject({ enemyHpPct: 60, telegraphPct: -40, enemyDmgPct: 25, bossSummons: true, floorHazards: true });
    expect(tierMods(bal, 99).tier).toBe(10);
  });
  it('open after the first win, one above the best cleared', () => {
    expect(tierSelectable(false, 0)).toBe(0);
    expect(tierSelectable(true, 0)).toBe(1);
    expect(tierSelectable(true, 4)).toBe(5);
    expect(tierSelectable(true, 10)).toBe(10);
  });
  it('a tier run has tougher, more numerous enemies', () => {
    const a = newGame(3, { combat: true, run: true }); a.run!.setMode('normal', 0); a.step(0.5);
    const b = newGame(3, { combat: true, run: true }); b.run!.setMode('normal', 5); b.step(0.5);
    const hp = (g: ReturnType<typeof newGame>) => g.world.bodies.filter((x) => x.kind !== 'hero').reduce((s, x) => s + x.hp, 0);
    for (const g of [a, b]) for (let i = 0; i < 600; i++) g.step(1 / 60);
    const n = (g: ReturnType<typeof newGame>) => g.run!.director.total;
    expect(n(b)).toBe(n(a) + 1);
    expect(hp(b)).toBeGreaterThan(hp(a));
    expect(b.combat!.walkMul).toBeCloseTo(1.15); expect(b.combat!.telegraphMul).toBe(1);
  });
  it('a tier higher than 0 saves and restores', () => {
    const g = newGame(4, { combat: true, run: true }); const store = memoryStore(); g.run!.storage = store;
    g.run!.setMode('normal', 3); g.step(0.5);
    const h = newGame(4, { combat: true, run: true }); h.run!.setMode('normal', 0);
    h.run!.restore(JSON.parse(store.get('slingbrawl.run')!)); expect(h.run!.tier).toBe(3);
  });
});

describe('daily', () => {
  it('same date gives the identical squad, biome, seed', () => {
    const a = dailySpec(data, 20261209); const b = dailySpec(data, 20261209);
    expect(a).toEqual(b);
    expect(new Set(a.squad).size).toBe(3);
    for (const id of a.squad) expect(data.heroes.find((h) => h.id === id)!.starter).toBe(true);
    expect(data.balance.run.biomes).toContain(a.biome);
    expect(dateKey(new Date(2026, 11, 9))).toBe(20261209);
  });
  it('different days vary', () => {
    const s = new Set<string>(); for (let d = 1; d <= 28; d++) { const x = dailySpec(data, 20261200 + d); s.add(x.biome + x.squad.join()); }
    expect(s.size).toBeGreaterThan(5);
  });
  it('two machines replay the same run (event-for-event)', () => {
    const play = (): string => {
      const spec = dailySpec(data, 20261209);
      const g = newGame(spec.seed, { combat: true, run: true, biome: spec.biome, squad: spec.squad });
      g.run!.setMode('daily'); const log: string[] = [];
      g.events.on('waveStart', (e) => log.push(`w${e.wave}`)); g.events.on('kill', (e) => log.push(`k${e.enemyDef}@${e.x.toFixed(3)},${e.z.toFixed(3)}`));
      for (let i = 0; i < 400; i++) g.step(1 / 60);
      g.run!.update(0);
      return JSON.stringify([log, g.world.bodies.map((b) => [b.defId, +b.x.toFixed(4), +b.z.toFixed(4), b.hp])]);
    };
    expect(play()).toBe(play());
  });
  it('daily runs are not saved; score weighs waves, kills, chain, win', () => {
    const g = newGame(5, { combat: true, run: true }); const store = memoryStore(); g.run!.storage = store; g.run!.setMode('daily'); g.step(0.5);
    expect(store.get('slingbrawl.run')).toBeNull();
    expect(dailyScore(data, 5, { kills: 10, bestChain: 4, time: 1 }, true)).toBe(500 + 100 + 80 + 500);
  });
});

describe('endless', () => {
  it('unlocks after all bosses, laps with +25% HP each', () => {
    expect(endlessUnlocked(data, [])).toBe(false);
    expect(endlessUnlocked(data, data.bosses.map((b) => b.id))).toBe(true);
    expect(endlessHpMul(bal, 0)).toBe(1); expect(endlessHpMul(bal, 2)).toBeCloseTo(1.5);
  });
  it('Endless walks every biome, then laps back to the first with tougher enemies', () => {
    const g = newGame(6, { combat: true, run: true }); const r = g.run!; r.setMode('endless');
    const biomes = bal.run.biomes;
    for (let b = 0; b < biomes.length; b++) {
      expect(g.biomeId).toBe(biomes[b]); expect(r.loop).toBe(0);
      until(g, 'draft'); r.skip(); until(g, 'draft'); r.skip(); until(g, 'draft'); r.skip(); until(g, 'draft'); r.skip();
      until(g, 'rest'); expect(r.restHeal()).toBe(true);
      expect(r.phase).toBe('fight');
    }
    expect(r.loop).toBe(1); expect(r.biomeIdx).toBe(0); expect(g.biomeId).toBe(biomes[0]); expect(r.waveIdx).toBe(0);
    expect(r.waveNo).toBe(biomes.length * bal.run.wavesPerBiome + 1);
    g.step(0.5); r.update(1);
    expect(r.phase).toBe('fight');
  });
});

describe('profile / gacha', () => {
  const mk = () => { const store = memoryStore(); return { store, p: new Profile(data, store) }; };
  it('20 cosmetics across 3 slots', () => {
    expect(data.cosmetics).toHaveLength(20);
    for (const cat of ['hat', 'trail', 'impact'] as const) expect(data.cosmetics.filter((c) => c.cat === cat).length).toBeGreaterThanOrEqual(6);
  });
  it('earns Xu per run, more on tiers; tier clear opens the next', () => {
    const { p } = mk();
    expect(p.runEnded({ kind: 'normal', tier: 0, won: true, coins: 100, score: 0 })).toBe(100);
    expect(p.data.won).toBe(true); expect(p.tierSelectable).toBe(1);
    expect(p.runEnded({ kind: 'normal', tier: 5, won: true, coins: 100, score: 0 })).toBe(150);
    expect(p.data.tierMax).toBe(5); expect(p.tierSelectable).toBe(6);
    p.runEnded({ kind: 'normal', tier: 9, won: false, coins: 10, score: 0 }); expect(p.data.tierMax).toBe(5);
  });
  it('pull spends Xu, adds new items, refunds duplicates, never goes negative', () => {
    const { p } = mk(); const rng = new Rng(9);
    expect(p.pull(1, rng)).toBeNull();
    p.data.xu = 10000;
    const r = p.pull(5, rng)!;
    expect(r).toHaveLength(5);
    expect(p.data.xu).toBe(10000 - bal.meta.gacha.five + r.reduce((s, x) => s + x.refund, 0));
    expect(p.data.owned.length).toBe(r.filter((x) => x.isNew).length);
    for (let i = 0; i < 60; i++) { p.data.xu += 500; p.pull(5, rng); }
    expect(p.data.owned).toHaveLength(20);
    expect(p.data.xu).toBeGreaterThan(0);
  });
  it('equip swaps within a slot, toggles off, refuses unowned', () => {
    const { p } = mk();
    expect(p.equip('hat_no')).toBe(false);
    p.data.owned.push('hat_no', 'hat_cuoi', 'trail_cam');
    p.equip('hat_no'); expect(p.data.equipped.hat).toBe('hat_no');
    p.equip('hat_cuoi'); expect(p.data.equipped.hat).toBe('hat_cuoi');
    p.equip('trail_cam'); expect(p.data.equipped.trail).toBe('trail_cam');
    p.equip('hat_cuoi'); expect(p.data.equipped.hat).toBe('');
  });
  it('save round trip; damaged or foreign data starts clean', () => {
    const { p, store } = mk();
    p.data.owned.push('hat_no'); p.equip('hat_no'); p.runEnded({ kind: 'daily', tier: 0, won: false, coins: 5, score: 700, dayKey: 20261209 });
    const back = readProfile(store, data);
    expect(back.equipped.hat).toBe('hat_no'); expect(back.daily['20261209']).toBe(700); expect(back.dailyBest).toBe(700);
    store.set(PROFILE_KEY, '{oops'); expect(readProfile(store, data)).toEqual(emptyProfile());
    store.set(PROFILE_KEY, JSON.stringify({ version: 1, owned: ['hat_no', 'ghost'], equipped: { hat: 'trail_cam' }, xu: -3 }));
    const c = readProfile(store, data); expect(c.owned).toEqual(['hat_no']); expect(c.equipped.hat).toBe(''); expect(c.xu).toBe(0);
  });
});

describe('tier 9 hazards', () => {
  it('drops puddles on enemy waves, same every time', () => {
    const zones = () => { const g = newGame(8, { combat: true, run: true }); g.run!.setMode('normal', 9); g.step(0.5); return g.world.zones.filter((z) => z.dps).map((z) => [z.x.toFixed(3), z.z.toFixed(3)]); };
    expect(zones()).toHaveLength(2); expect(zones()).toEqual(zones());
    const g = newGame(8, { combat: true, run: true }); g.run!.setMode('normal', 8); g.step(0.5);
    expect(g.world.zones.filter((z) => z.dps)).toHaveLength(0);
  });
});
