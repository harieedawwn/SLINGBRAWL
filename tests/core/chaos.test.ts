import { describe, expect, it } from 'vitest';
import { memoryStore, readSave, rollElite, SAVE_KEY, SAVE_VERSION } from '../../src/core/run';
import { Rng } from '../../src/core/sim';
import { data, newGame } from '../helpers';

type G = ReturnType<typeof newGame>;
const bal = data.balance;
const foes = (g: G) => g.world.bodies.filter((b) => b.kind !== 'hero');
const killAll = (g: G): void => { for (const b of foes(g)) g.skills.hurt(b, 99999, 'skill', 0, 0); };
function until(g: G, phase: string): void {
  const r = g.run!;
  for (let t = 0; t < 40 * 60 && r.phase !== phase; t++) { if (r.phase === 'fight') killAll(g); g.step(1 / 60); }
  expect(r.phase).toBe(phase);
}
const chaosGame = (seed = 7, biome?: string): G => {
  const g = newGame(seed, { combat: true, run: true, ...(biome ? { biome } : {}) });
  g.run!.setMode('chaos'); g.reset();
  return g;
};
/** Enemies a wave spawns in total (director.total once the wave has started). */
const spawnTotal = (g: G): number => { g.step(0.1); return g.run!.director.total; };

describe('Hỗn Loạn', () => {
  it('spawn counts: x1.5 / x1.8 / x2.0 by biome (normal runs unchanged)', () => {
    const n = newGame(3, { combat: true, run: true }); const base = spawnTotal(n);
    for (const [i, id] of bal.run.biomes.entries()) {
      const g = chaosGame(3, id); const wave = data.biomes.find((b) => b.id === id)!.waves[0]!;
      const want = Object.values(wave).reduce<number>((a, k) => a + Math.max(1, Math.round(Number(k) * (bal.chaos.enemyMul[i] as number))), 0);
      expect(spawnTotal(g)).toBe(want);
    }
    expect(base).toBe(Object.values(data.biomes[0]!.waves[0]!).reduce<number>((a, k) => a + Number(k), 0));
  });

  it('enemies come in 2 pulses: the second only after the first thins out', () => {
    const g = chaosGame(5); g.step(0.1);
    const d = g.run!.director; const total = d.total;
    for (let i = 0; i < 60 * 3; i++) g.step(1 / 60);
    expect(foes(g).length).toBeLessThan(total); // not everything is on the court at once
    until(g, 'draft'); // and the wave still finishes
  });

  it('elite roll rate is 15% ±3 over 1000 seeded spawns', () => {
    const rng = new Rng(2026); let n = 0;
    for (let i = 0; i < 1000; i++) if (rollElite(rng, bal.chaos.eliteChance)) n++;
    expect(n / 1000).toBeGreaterThan(0.12); expect(n / 1000).toBeLessThan(0.18);
  });

  it('an elite is +20% size, +60% HP, pays x2 and drops a shot', () => {
    const g = chaosGame(9); g.run!.update(0.01);
    const id = data.enemies[0]!.id; const def = data.enemies[0]!;
    const e = g.addEnemy(id, 2, 0, 1, true);
    expect(e.elite).toBe(true); expect(e.hp).toBe(Math.round(def.hp * 1.6)); expect(e.r).toBeCloseTo(def.radius * 1.2, 5);
    const shots = g.charges; const coins = g.run!.coins;
    g.skills.hurt(e, 99999, 'skill', 0, 0); g.step(1 / 60);
    expect(g.charges).toBe(shots + 1);
    expect(g.run!.coins - coins).toBeGreaterThanOrEqual(Math.round(bal.run.coinsPerKill[0] * 2));
  });

  it('draft: 4 cards + 1 free reroll; shop prices -15%', () => {
    const g = chaosGame(7); const r = g.run!;
    const n = newGame(7, { combat: true, run: true });
    expect(r.restPrice).toBe(Math.round(bal.run.restStop.rareRelicCost * 0.85));
    expect(r.restPrice).toBeLessThan(n.run!.restPrice);
    until(g, 'draft'); expect(r.offers).toHaveLength(4); expect(r.freeRerolls).toBe(1);
    r.coins = 100; r.reroll(); r.reroll();
    expect(r.rerollPrice).toBe(Math.round((bal.run.reroll.base + bal.run.reroll.step) * 0.85)); // free one used, one paid so far
  });

  it('stacks go to 99 in chaos, 3 otherwise', () => {
    const g = chaosGame(2); for (let i = 0; i < 20; i++) g.run!.engine.add('stud');
    expect(g.run!.engine.stacksOf('stud')).toBe(20);
    const n = newGame(2, { combat: true, run: true }); for (let i = 0; i < 20; i++) n.run!.engine.add('stud');
    expect(n.run!.engine.stacksOf('stud')).toBe(3);
  });

  it('chaos shot budget is +2 over normal on the opening waves', () => {
    const g = chaosGame(4); g.step(0.1);
    expect(g.charges).toBe(11);
  });
});

describe('Tiến Hoá Cộng Hưởng', () => {
  const evos = data.relics.filter((r) => r.evolution);
  it('6 evolutions, each backed by two real relics', () => {
    expect(evos).toHaveLength(6);
    for (const e of evos) for (const n of e.evolution!.needs) expect(data.relics.some((r) => r.id === n.id && !r.evolution)).toBe(true);
  });

  it.each(evos.map((e) => [e.id, e] as const))('%s is offered once its pair is held, and can be taken once', (_id, e) => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = chaosGame(seed); const r = g.run!;
      for (const n of e.evolution!.needs) for (let i = 0; i < n.n; i++) r.engine.add(n.id);
      until(g, 'draft');
      expect(r.offers).toHaveLength(4);
      if (r.offers.includes(e.id)) {
        expect(r.offers[0]).toBe(e.id);
        r.pick(e.id); expect(r.engine.has(e.id)).toBe(true);
        expect(r.engine.add(e.id)).toBe(false); // held once
        return;
      }
    }
    throw new Error('evolution never offered in 12 seeds');
  });

  it('is not offered without its pair, and never in normal runs', () => {
    const g = chaosGame(3); until(g, 'draft');
    for (const e of evos) expect(g.run!.offers).not.toContain(e.id);
    const n = newGame(3, { combat: true, run: true });
    for (const e of evos) for (const x of e.evolution!.needs) for (let i = 0; i < x.n; i++) n.run!.engine.add(x.id);
    for (let k = 0; k < 3; k++) { until(n, 'draft'); for (const e of evos) expect(n.run!.offers).not.toContain(e.id); n.run!.skip(); }
  });

  const arm = (id: string) => {
    const g = chaosGame(11); const r = g.run!; r.update(0.01);
    const def = data.relics.find((x) => x.id === id)!;
    for (const n of def.evolution!.needs) for (let i = 0; i < n.n; i++) r.engine.add(n.id);
    expect(r.engine.add(id)).toBe(true);
    return g;
  };
  const hero0 = (g: G) => g.world.bodies.filter((b) => b.kind === 'hero')[0]!;

  it('Bão Sét: a wall bounce hurts up to 3 enemies', () => {
    const g = arm('storm_chain'); for (const b of foes(g)) g.removeBody(b.id);
    const es = [0, 1, 2].map((i) => g.addEnemy(data.enemies[0]!.id, 2 + i, i - 1));
    g.events.emit('wall', { bodyId: hero0(g).id, bodyKind: 'hero', defId: hero0(g).defId, shotId: 1, x: 0, z: 0, nx: 1, nz: 0, speed: 8 });
    expect(es.filter((e) => e.hp < data.enemies[0]!.hp).length).toBe(3);
  });

  it('Biển Lửa: a kill opens a pool that burns nearby enemies', () => {
    const g = arm('fire_sea'); for (const b of foes(g)) g.removeBody(b.id);
    const a = g.addEnemy(data.enemies[0]!.id, 3, 0, 5); const b = g.addEnemy(data.enemies[0]!.id, 4, 0.5, 5);
    g.events.emit('kill', { shotId: 0, enemyId: 999, enemyDef: 'x', x: 3, z: 0 });
    const hp = b.hp; for (let i = 0; i < 240 * 2; i++) g.step(1 / 240);
    expect(b.hp).toBeLessThan(hp); expect(a).toBeTruthy();
  });

  it('Bão Tuyết: a hit freezes; a frozen kill shatters the neighbours', () => {
    const g = arm('blizzard'); for (const b of foes(g)) g.removeBody(b.id);
    const a = g.addEnemy(data.enemies[0]!.id, 3, 0, 5); const b = g.addEnemy(data.enemies[0]!.id, 4, 0, 5);
    const h = hero0(g);
    g.events.emit('enemyHit', { shotId: 0, chain: 1, heroId: h.defId, heroBodyId: h.id, enemyId: a.id, enemyDef: a.defId, impact: 5, x: 3, z: 0, nx: 1, nz: 0, hvx: 1, hvz: 0 });
    expect(g.skills.isFrozen(a.id)).toBe(true);
    const hp = b.hp; g.events.emit('kill', { shotId: 0, enemyId: a.id, enemyDef: a.defId, x: 3, z: 0 });
    expect(b.hp).toBeLessThan(hp);
  });

  it('Cuồng Huyết: an overdraft shot hits x2', () => {
    const g = arm('blood_frenzy'); for (const b of foes(g)) g.removeBody(b.id);
    const h = hero0(g); const e = g.addEnemy(data.enemies[0]!.id, 3, 0, 50); e.hp = 1e6;
    g.events.emit('launch', { shotId: 1, heroId: h.defId, bodyId: h.id, x: h.x, z: h.z, dirX: 1, dirZ: 0, speed: 5 });
    g.events.emit('overdraft', { n: 1, cost: 20, hp: 50, lethalSpared: false });
    expect(g.hitMods.length).toBeGreaterThan(0);
    const m = g.hitMods.reduce((a, f) => a * (f({ shotId: 1, chain: 1, heroId: h.defId, heroBodyId: h.id, enemyId: e.id, enemyDef: e.defId, impact: 6, x: 3, z: 0, nx: 1, nz: 0, hvx: 1, hvz: 0 }, {} as never, { interrupt: false })?.mul ?? 1), 1);
    expect(m).toBeGreaterThanOrEqual(2);
  });

  it('Vũ Điệu Phân Thân: a tyre bounce spawns a copy, max 3', () => {
    const g = arm('clone_dance'); const h = hero0(g);
    g.launch(h.defId, 1, 0, 0.1); const shot = h.shotId; const n0 = g.world.bodies.length;
    for (let i = 0; i < 5; i++) g.events.emit('bumper', { bodyId: h.id, bodyKind: 'hero', defId: h.defId, shotId: shot, kind: 'tire', x: 0, z: 0, speed: 6 });
    expect(g.world.bodies.length - n0).toBe(3);
  });

  it('Hố Đen Tử Thần: a bump opens a hole that ends in a crit blast', () => {
    const g = arm('black_hole_doom'); for (const b of foes(g)) g.removeBody(b.id);
    const e = g.addEnemy(data.enemies[0]!.id, 1.5, 0, 5); const h = hero0(g); const hp = e.hp;
    g.events.emit('allyBump', { shotId: 1, chain: 2, striker: h.defId, struck: h.defId, strikerId: h.id, struckId: h.id, x: 1, z: 0, relSpeed: 5 });
    for (let i = 0; i < 240 * 2; i++) g.step(1 / 240);
    expect(e.hp).toBeLessThan(hp);
  });
});

describe('saves', () => {
  it('a v2 run save migrates to v3 and loads', () => {
    const store = memoryStore();
    store.set(SAVE_KEY, JSON.stringify({ version: 2, seed: 5, squad: ['a', 'b', 'c'], biome: 'san_thuong', waveIdx: 1, phase: 'fight', coins: 10, relics: [], hp: 100, offers: [], rerolls: 0, restOffer: '', stats: { kills: 1, bestChain: 2, time: 3 }, daily: { '20261209': 1 } }));
    const s = readSave(store); expect(s).not.toBeNull(); expect(s!.version).toBe(SAVE_VERSION); expect(SAVE_VERSION).toBe(3);
    expect(JSON.stringify(s)).not.toContain('2026');
  });
});

describe('determinism', () => {
  it('the same seed replays the same chaos wave', () => {
    const play = (): string => {
      const g = chaosGame(21); const log: string[] = [];
      g.events.on('kill', (e) => log.push(`k${e.enemyDef}${e.elite ? '*' : ''}@${e.x.toFixed(3)}`));
      for (let i = 0; i < 600; i++) { if (i % 60 === 30) for (const b of foes(g).slice(0, 2)) g.skills.hurt(b, 99999, 'skill', 0, 0); g.step(1 / 60); }
      return JSON.stringify([log, g.world.bodies.map((b) => [b.defId, +b.x.toFixed(3), b.hp, b.elite === true])]);
    };
    expect(play()).toBe(play());
  });
});
