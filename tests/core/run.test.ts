import { describe, expect, it } from 'vitest';
import { drawOffers, memoryStore, readSave, rerollCost, SAVE_KEY, type RunSave } from '../../src/core/run';
import { Rng } from '../../src/core/sim';
import { data, newGame, run as stepFor } from '../helpers';

const bal = data.balance;
const weights = bal.run.rarityWeights;

function runGame(seed = 7) {
  const g = newGame(seed, { combat: true, run: true });
  const store = memoryStore();
  g.run!.storage = store;
  return { g, r: g.run!, store };
}
const snapWave = (g: ReturnType<typeof newGame>): number => g.snapshot().wave;
const killAll = (g: ReturnType<typeof newGame>): void => {
  for (const b of g.world.bodies.filter((x) => x.kind !== 'hero')) g.skills.hurt(b, 99999, 'skill', 0, 0);
};
/** Step until the run reaches `phase`, wiping enemies as they spawn. */
function until(g: ReturnType<typeof newGame>, phase: string, max = 40): void {
  const r = g.run!;
  for (let t = 0; t < max * 60 && r.phase !== phase; t++) { if (r.phase === 'fight') killAll(g); g.step(1 / 60); }
  expect(r.phase).toBe(phase);
}

describe('draft', () => {
  it('draws 3 distinct relics from the registry, never owned ones', () => {
    const rng = new Rng(1);
    for (let i = 0; i < 200; i++) {
      const owned = ['spring_pad', 'stud'];
      const o = drawOffers(data.relics, weights.san_thuong!, owned, 3, rng);
      expect(o).toHaveLength(3);
      expect(new Set(o).size).toBe(3);
      for (const id of o) {
        expect(owned).not.toContain(id);
        expect(data.relics.find((r) => r.id === id)!.group).toBeLessThan(4);
      }
    }
  });
  it('rarity follows the biome weights', () => {
    for (const biome of ['san_thuong', 'quang_truong_bang'] as const) {
      const w = weights[biome]!; const rng = new Rng(11);
      const n = 6000; const count = { common: 0, rare: 0, epic: 0 };
      for (let i = 0; i < n; i++) { const id = drawOffers(data.relics, w, [], 1, rng)[0]!; count[data.relics.find((r) => r.id === id)!.rarity]++; }
      const total = w.common + w.rare + w.epic;
      for (const k of ['common', 'rare', 'epic'] as const) expect(count[k] / n).toBeCloseTo(w[k] / total, 1);
    }
  });
  it('returns fewer cards when the pool runs dry and honours the rarity filter', () => {
    const all = data.relics.filter((r) => r.group < 4).map((r) => r.id);
    expect(drawOffers(data.relics, weights.san_thuong!, all.slice(1), 3, new Rng(2))).toEqual([all[0]]);
    const rare = drawOffers(data.relics, { common: 0, rare: 1, epic: 0 }, [], 1, new Rng(2), 'rare')[0]!;
    expect(data.relics.find((r) => r.id === rare)!.rarity).toBe('rare');
  });
  it('reroll costs 50, +25 each, and coin_rain halves them', () => {
    expect([0, 1, 2, 3].map((n) => rerollCost(bal, n))).toEqual([50, 75, 100, 125]);
    expect([0, 1].map((n) => rerollCost(bal, n, 0.5))).toEqual([25, 38]);
  });
});

describe('run loop', () => {
  it('plays a full Sân Thượng run: 4 waves, draft each, boss wave, rest stop, win', () => {
    const { g, r, store } = runGame();
    expect(data.biomes[0]!.waves).toHaveLength(5);
    for (let w = 0; w < 4; w++) {
      until(g, 'draft');
      expect(r.waveIdx).toBe(w);
      expect(r.offers).toHaveLength(3);
      expect(r.pick(r.offers[0]!)).toBe(true);
      expect(r.phase).toBe('fight');
    }
    expect(r.relics).toHaveLength(4);
    expect(r.isBossWave).toBe(true);
    const coins = r.coins;
    until(g, 'rest');
    expect(r.coins).toBeGreaterThanOrEqual(coins + bal.run.coinsBoss);
    expect(readSave(store)?.phase).toBe('rest');
    g.team.hp = 1;
    expect(r.restHeal()).toBe(true);
    expect(g.team.hp).toBe(1 + Math.round(g.team.max * 0.5));
    // the run walks on: biome 2, wave 1, same team HP
    expect(r.phase).toBe('fight'); expect(r.biomeIdx).toBe(1); expect(r.waveIdx).toBe(0); expect(g.biomeId).toBe(bal.run.biomes[1]);
  });
  it('walks Sân Thượng → Chợ Đêm → Sân Băng and is won after boss 3', () => {
    const { g, r, store } = runGame();
    expect(r.waveTotal).toBe(15);
    const seen: string[] = [g.biomeId];
    r.coins = 400; const relicsBefore = (): number => r.relics.reduce((n, id) => n + r.engine.stacksOf(id), 0);
    for (let b = 0; b < 3; b++) {
      expect(r.biomeIdx).toBe(b); expect(g.biomeId).toBe(bal.run.biomes[b]);
      for (let w = 0; w < 4; w++) { until(g, 'draft'); expect(r.wavesDone).toBe(b * 5 + w); r.pick(r.offers[0]!); }
      expect(r.isBossWave).toBe(true);
      until(g, 'rest');
      expect(readSave(store)?.biomeIdx).toBe(b);
      if (b === 1) { expect(r.restBuy()).toBe(true); } else r.restHeal();
      if (b < 2) { seen.push(g.biomeId); expect(r.phase).toBe('fight'); }
    }
    expect(r.phase).toBe('won');
    expect(seen).toEqual(['san_thuong', 'hem_chao_nong', 'quang_truong_bang']);
    expect(relicsBefore()).toBeGreaterThanOrEqual(12);
    expect(store.get(SAVE_KEY)).toBeNull();
  });
  it('carries team HP, coins and boosts into the next biome and loads its court', () => {
    const { g, r } = runGame();
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.skip(); }
    until(g, 'rest');
    const hid = g.squadIds[0]!; const coins = r.coins; g.team.hp = 100;
    const next = data.biomes[1]!;
    r.restBoost(hid);
    expect(g.team.hp).toBe(100); expect(r.coins).toBe(coins); expect(r.boost[hid]).toBe(bal.run.restStop.heroDmgPct);
    expect(g.world.friction).toBe(next.friction); expect(g.world.bumpers).toHaveLength(next.bumpers.length);
    expect(g.world.zones.length).toBeGreaterThanOrEqual(next.zones.filter((z) => !z.random).length);
    expect(g.world.bodies.filter((b) => b.kind === 'hero')).toHaveLength(3);
    stepFor(g, 1);
    const hp0 = g.world.bodies.find((b) => b.kind === 'enemy')!;
    expect(hp0).toBeDefined();
    expect(snapWave(g)).toBe(6);
  });
  it('staggers entry and never has more than 14 enemies on court', () => {
    const { g } = runGame();
    let peak = 0; let first = -1;
    for (let i = 0; i < 600; i++) {
      g.step(1 / 60);
      const n = g.world.bodies.filter((b) => b.kind === 'enemy').length;
      peak = Math.max(peak, n);
      if (first < 0 && n > 0) { first = n; }
    }
    expect(first).toBe(1);
    expect(peak).toBeLessThanOrEqual(bal.run.maxEnemiesOnCourt);
    expect(peak).toBeGreaterThanOrEqual(4);
  });
  it('scales enemy HP per wave', () => {
    const { g, r } = runGame();
    stepFor(g, 0.5);
    const hp0 = g.world.bodies.find((b) => b.defId === 'binh_son')!.hp;
    killAll(g); until(g, 'draft'); r.skip();
    stepFor(g, 2);
    const hp1 = g.world.bodies.find((b) => b.defId === 'binh_son')!.hp;
    expect(hp1).toBe(Math.round(hp0 * (1 + bal.run.hpScale.perWave)));
  });
  it('draft: skip gives coins, reroll charges the price and grows it, pick adds the relic', () => {
    const { g, r } = runGame();
    until(g, 'draft');
    r.coins = 500;
    const before = [...r.offers];
    expect(r.rerollPrice).toBe(50);
    expect(r.reroll()).toBe(true);
    expect(r.coins).toBe(450); expect(r.rerollPrice).toBe(75);
    expect(r.offers).not.toEqual(before);
    r.coins = 10;
    expect(r.reroll()).toBe(false);
    expect(r.coins).toBe(10);
    r.skip();
    expect(r.coins).toBe(10 + bal.run.skipCoins);
    expect(r.relics).toHaveLength(0);
    until(g, 'draft');
    expect(r.rerollPrice).toBe(50); // resets each draft
    expect(r.pick('not_offered')).toBe(false);
    const id = r.offers[1]!;
    expect(r.pick(id)).toBe(true);
    expect(r.relics).toEqual([id]);
  });
  it('rest stop: buy needs coins, boost adds damage to one hero', () => {
    const { g, r } = runGame();
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.skip(); }
    until(g, 'rest');
    expect(r.restOffer).not.toBe('');
    expect(data.relics.find((x) => x.id === r.restOffer)!.rarity).toBe('rare');
    r.coins = bal.run.restStop.rareRelicCost - 1;
    expect(r.restBuy()).toBe(false);
    expect(r.phase).toBe('rest');
    const hid = g.squadIds[0]!;
    expect(r.restBoost(hid)).toBe(true);
    expect(r.boost[hid]).toBe(bal.run.restStop.heroDmgPct);
    expect(r.phase).toBe('fight');
  });
  it('losing ends the run and clears the save', () => {
    const { g, r, store } = runGame();
    stepFor(g, 0.2);
    expect(store.get(SAVE_KEY)).not.toBeNull();
    g.team.hp = 0; g.combat!.over = true;
    stepFor(g, 0.1);
    expect(r.phase).toBe('lost');
    expect(store.get(SAVE_KEY)).toBeNull();
  });
  it('restart gives a fresh run', () => {
    const { g, r } = runGame();
    until(g, 'draft'); r.pick(r.offers[0]!);
    g.reset();
    expect(r.relics).toHaveLength(0); expect(r.coins).toBe(0); expect(r.waveIdx).toBe(0); expect(r.phase).toBe('fight');
    expect(g.mods.bounceMul).toBe(1);
  });
  it('same seed + same inputs replay identically', () => {
    const play = (): string => {
      const { g, r } = runGame(21);
      until(g, 'draft'); r.pick(r.offers[0]!); stepFor(g, 1);
      return `${g.hash()}|${r.coins}|${r.offers.join()}`;
    };
    expect(play()).toBe(play());
  });
});

describe('biome scaling', () => {
  it('enemy HP grows per biome and per wave', () => {
    const { g, r } = runGame();
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.skip(); }
    until(g, 'rest'); r.restHeal();
    stepFor(g, 0.5);
    const e = g.world.bodies.find((b) => b.kind === 'enemy')!;
    const def = data.enemies.find((d) => d.id === e.defId)!;
    expect(e.hp).toBe(Math.round(def.hp * (1 + bal.run.hpScale.perBiome)));
  });
});

describe('save / resume', () => {
  const resume = (save: RunSave) => {
    const g = newGame(save.seed, { combat: true, run: true, squad: save.squad, biome: save.biome });
    g.run!.restore(save);
    return g;
  };
  it('a draft screen resumes with the same cards, relics, coins, HP', () => {
    const { g, r, store } = runGame();
    until(g, 'draft'); r.pick(r.offers[0]!);
    until(g, 'draft'); r.coins = 321; g.team.hp = 77;
    r.reroll(); // persists
    const save = readSave(store)!;
    expect(save.phase).toBe('draft');
    const g2 = resume(save); const r2 = g2.run!;
    expect(r2.phase).toBe('draft');
    expect(r2.offers).toEqual(r.offers);
    expect(r2.relics).toEqual(r.relics);
    expect(r2.coins).toBe(r.coins);
    expect(r2.waveIdx).toBe(1);
    expect(g2.team.hp).toBe(77);
    expect(g2.mods.bounceMul).toBe(g.mods.bounceMul);
  });
  it('mid-wave reload resumes at the start of that wave', () => {
    const { g, r, store } = runGame();
    until(g, 'draft'); r.pick(r.offers[0]!);
    stepFor(g, 2); // wave 2 is under way
    const save = readSave(store)!;
    expect(save.phase).toBe('fight'); expect(save.waveIdx).toBe(1);
    const g2 = resume(save);
    stepFor(g2, 0.5);
    expect(g2.run!.phase).toBe('fight');
    expect(g2.run!.waveNo).toBe(2);
    expect(g2.world.bodies.some((b) => b.kind === 'enemy')).toBe(true);
    expect(g2.run!.relics).toEqual(r.relics);
  });
  it('damaged, unknown-version or missing saves are ignored', () => {
    const s = memoryStore();
    expect(readSave(s)).toBeNull();
    s.set(SAVE_KEY, '{nope'); expect(readSave(s)).toBeNull();
    s.set(SAVE_KEY, JSON.stringify({ version: 99 })); expect(readSave(s)).toBeNull();
    s.set(SAVE_KEY, JSON.stringify({ version: 1, seed: 1 })); expect(readSave(s)).toBeNull();
  });
});

describe('save: biome walk', () => {
  const resumeFrom = (save: RunSave) => {
    const g = newGame(save.seed, { combat: true, run: true, squad: save.squad, biome: save.biome });
    g.run!.restore(save);
    return g;
  };
  it('resume mid-biome-2 keeps the biome, wave, scaling and relics', () => {
    const { g, r, store } = runGame();
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.pick(r.offers[0]!); }
    until(g, 'rest'); r.restHeal();
    until(g, 'draft'); r.pick(r.offers[0]!);
    stepFor(g, 1);
    const save = readSave(store)!;
    expect(save.biome).toBe('hem_chao_nong'); expect(save.biomeIdx).toBe(1); expect(save.waveIdx).toBe(1);
    const g2 = resumeFrom(JSON.parse(JSON.stringify(save)) as RunSave); const r2 = g2.run!;
    expect(g2.biomeId).toBe('hem_chao_nong'); expect(r2.biomeIdx).toBe(1); expect(r2.relics).toEqual(r.relics);
    stepFor(g2, 1);
    expect(r2.phase).toBe('fight'); expect(r2.waveNo).toBe(7);
    // finishing the biome moves to the third, not back to the first
    for (let w = 1; w < 4; w++) { until(g2, 'draft'); r2.skip(); }
    until(g2, 'rest'); r2.restHeal();
    expect(g2.biomeId).toBe('quang_truong_bang'); expect(r2.biomeIdx).toBe(2);
  });
  it('old version-1 saves (no biomeIdx) load; the index comes from their biome', () => {
    const { store } = runGame();
    const old = { version: 1, seed: 5, squad: ['capy', 'spray_jelly', 'bun_bao'], biome: 'quang_truong_bang', waveIdx: 2, phase: 'fight', coins: 40, relics: [], boost: {}, hp: 150, offers: [], rerolls: 0, restOffer: '', drafts: 2, stats: { kills: 3, bestChain: 2, time: 90 } };
    store.set(SAVE_KEY, JSON.stringify(old));
    const save = readSave(store);
    expect(save).not.toBeNull();
    const squad = data.heroes.filter((h) => h.starter).slice(0, 3).map((h) => h.id);
    const g = resumeFrom({ ...save!, squad });
    expect(g.biomeId).toBe('quang_truong_bang'); expect(g.run!.biomeIdx).toBe(2); expect(g.run!.waveIdx).toBe(2);
    stepFor(g, 0.5);
    expect(g.run!.phase).toBe('fight');
  });
  it('a daily run plays its one biome and is won at its rest stop', () => {
    const g = newGame(3, { combat: true, run: true, biome: 'hem_chao_nong' }); const r = g.run!;
    r.setMode('daily', 0, 'hem_chao_nong'); g.reset();
    expect(g.biomeId).toBe('hem_chao_nong'); expect(r.biomeIdx).toBe(0); expect(r.waveTotal).toBe(5);
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.skip(); }
    until(g, 'rest'); r.restHeal();
    expect(r.phase).toBe('won');
  });
  it('a restart after a full walk goes back to Sân Thượng', () => {
    const { g, r } = runGame();
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.skip(); }
    until(g, 'rest'); r.restHeal();
    g.reset();
    expect(g.biomeId).toBe('san_thuong'); expect(r.biomeIdx).toBe(0); expect(r.waveIdx).toBe(0);
  });
});
