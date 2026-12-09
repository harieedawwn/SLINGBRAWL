import { describe, expect, it } from 'vitest';
import { RELIC_EFFECTS, RelicEngine } from '../../src/core/relics';
import type { GameEvents } from '../../src/core/events';
import { data, newGame, place } from '../helpers';

const mk = (ids: string[], seed = 3) => {
  const g = newGame(seed, { combat: true });
  const eng = new RelicEngine(g);
  for (const id of ids) expect(eng.add(id)).toBe(true);
  return { g, eng };
};
const hero = (g: ReturnType<typeof newGame>) => g.world.bodies.find((b) => b.kind === 'hero')!;
const wallEv = (g: ReturnType<typeof newGame>, shotId = 1, x = 0, z = 0): GameEvents['wall'] =>
  ({ bodyId: hero(g).id, bodyKind: 'hero', defId: hero(g).defId, shotId, x, z, nx: 1, nz: 0, speed: 8 });
const hitEv = (over: Partial<GameEvents['enemyHit']> = {}): GameEvents['enemyHit'] =>
  ({ shotId: 1, chain: 1, heroId: 'x', heroBodyId: 1, enemyId: 2, enemyDef: 'binh_son', impact: 6, x: 0, z: 0, nx: 1, nz: 0, hvx: 1, hvz: 0, ...over });
const enemy = (g: ReturnType<typeof newGame>, x: number, z: number) => { const b = g.addEnemy('binh_son', x, z); return b; };
const hitMul = (g: ReturnType<typeof newGame>, e: GameEvents['enemyHit'], st: { fx: number; fz: number }, interrupt = false) => {
  let mul = 1; let crit = false;
  for (const m of g.hitMods) { const r = m(e, st as never, { interrupt }); if (r?.mul) mul *= r.mul; if (r?.crit) crit = true; }
  return { mul, crit };
};

describe('relic data', () => {
  it('registry covers exactly groups 1 and 2', () => {
    const have = data.relics.filter((r) => RELIC_EFFECTS[r.effect]).map((r) => r.group);
    expect(have).toHaveLength(17);
    expect(new Set(have)).toEqual(new Set([1, 2]));
    for (const r of data.relics.filter((x) => x.group < 3)) expect(RELIC_EFFECTS[r.effect], r.id).toBeTypeOf('function');
  });
  it('engine refuses unknown and duplicate relics and clear() restores mods', () => {
    const { g, eng } = mk(['spring_pad']);
    expect(eng.add('spring_pad')).toBe(false);
    expect(eng.add('nope')).toBe(false);
    expect(g.mods.bounceMul).toBeCloseTo(1.25);
    eng.clear();
    expect(g.mods.bounceMul).toBe(1);
  });
});

describe('group 1 relics', () => {
  it('spring_pad: stronger wall bounce', () => {
    const { g } = mk(['spring_pad']);
    const h = hero(g); place(h, 5.5, 0.3, 10, 0);
    for (let i = 0; i < 40; i++) g.step(1 / 240);
    expect(h.vx).toBeLessThan(0);
    expect(Math.abs(h.vx)).toBeGreaterThan(10 * 0.86 * 1.2 * 0.8); // faster than a plain 0.86 bounce would leave after drag
  });
  it('push_glove: enemy keeps more speed after a hit', () => {
    const plain = newGame(5, { combat: true }); const { g } = mk(['push_glove'], 5);
    const run = (game: typeof g) => {
      const h = hero(game); const e = enemy(game, 2, 1.5);
      place(h, 0.3, 1.5, 12, 0); h.shotId = 99;
      game.shots.set(99, { id: 99, owner: h.id, members: new Set([h.id]), chain: 1, t: 0, bounces: 0, overtime: false, refunded: false });
      for (let i = 0; i < 60 && e.vx < 1; i++) game.step(1 / 240);
      return Math.hypot(e.vx, e.vz);
    };
    expect(run(g)).toBeGreaterThan(run(plain) * 1.2);
  });
  it('fast_charge: charge regen takes less time', () => {
    const { g } = mk(['fast_charge']);
    g.charges = 0;
    const need = g.bal.charges.regen * 0.85;
    for (let i = 0; i < Math.ceil((need + 0.05) * 240); i++) g.step(1 / 240);
    expect(g.charges).toBe(1);
  });
  it('spare_potion: heals 20% of max on wave end', () => {
    const { g } = mk(['spare_potion']);
    g.team.hp = 10;
    g.events.emit('waveEnd', { biome: 'san_thuong', wave: 1 });
    expect(g.team.hp).toBe(10 + Math.round(g.team.max * 0.2));
    g.team.hp = g.team.max - 1;
    g.events.emit('waveEnd', { biome: 'san_thuong', wave: 2 });
    expect(g.team.hp).toBe(g.team.max);
  });
  it('coin_rain: +50% coins, rerolls half price', () => {
    const { g } = mk(['coin_rain']);
    expect(g.mods.coinMul).toBeCloseTo(1.5);
    expect(g.mods.rerollMul).toBeCloseTo(0.5);
  });
  it('backstab: only hits from behind get the bonus', () => {
    const { g } = mk(['backstab']);
    expect(hitMul(g, hitEv({ hvx: 5, hvz: 0 }), { fx: 1, fz: 0 }).mul).toBeCloseTo(1.6);
    expect(hitMul(g, hitEv({ hvx: 5, hvz: 0 }), { fx: -1, fz: 0 }).mul).toBe(1);
  });
  it('light_body: less drag and more damage', () => {
    const { g } = mk(['light_body']);
    expect(g.mods.heroFrictionMul).toBeCloseTo(0.75);
    expect(hitMul(g, hitEv(), { fx: 0, fz: 1 }).mul).toBeCloseTo(1.4);
  });
  it('heavy_body: heavier heroes, team takes 20% less', () => {
    const g0 = newGame(3, { combat: true }); const m0 = hero(g0).mass;
    const { g } = mk(['heavy_body']);
    expect(hero(g).mass).toBeCloseTo(m0 * 1.4);
    g.combat!.damageTeam(10, hero(g), 0, 0);
    expect(g.team.max - g.team.hp).toBe(8);
  });
});

describe('group 2 relics', () => {
  it('chain_crit: crit from chain 3', () => {
    const { g } = mk(['chain_crit']);
    expect(hitMul(g, hitEv({ chain: 2 }), { fx: 0, fz: 1 }).crit).toBe(false);
    expect(hitMul(g, hitEv({ chain: 3 }), { fx: 0, fz: 1 }).crit).toBe(true);
  });
  it('nitro_tire: speed and damage stack per wall bounce, max 3, reset on shot end', () => {
    const { g } = mk(['nitro_tire']);
    const h = hero(g); place(h, 0, 0, 2, 0);
    for (let i = 0; i < 5; i++) g.events.emit('wall', wallEv(g));
    expect(h.vx).toBeCloseTo(2 * 1.5 ** 3);
    expect(hitMul(g, hitEv(), { fx: 0, fz: 1 }).mul).toBeCloseTo(1.6);
    g.events.emit('shotEnd', { shotId: 1, chain: 1, duration: 1, bounces: 3 });
    expect(hitMul(g, hitEv(), { fx: 0, fz: 1 }).mul).toBe(1);
  });
  it('chain_armor: shield once per shot at chain 3', () => {
    const { g } = mk(['chain_armor']);
    const bump = (chain: number): GameEvents['allyBump'] => ({ shotId: 1, chain, striker: 'a', struck: 'b', strikerId: 1, struckId: 2, x: 0, z: 0, relSpeed: 5 });
    g.events.emit('allyBump', bump(2)); expect(g.team.shield).toBe(0);
    g.events.emit('allyBump', bump(3)); g.events.emit('allyBump', bump(4));
    expect(g.team.shield).toBe(15);
  });
  it('ice_shards: a frozen kill bursts, a normal kill does not', () => {
    const { g } = mk(['ice_shards']);
    const dead = enemy(g, 0, 0); const near = enemy(g, 0.8, 0); const far = enemy(g, 5, 3);
    const hp = near.hp;
    g.events.emit('kill', { shotId: 0, enemyId: dead.id, enemyDef: 'binh_son', x: 0, z: 0 });
    expect(near.hp).toBe(hp);
    g.skills.freeze(dead, 2);
    g.events.emit('kill', { shotId: 0, enemyId: dead.id, enemyDef: 'binh_son', x: 0, z: 0 });
    expect(near.hp).toBe(hp - 20);
    expect(far.hp).toBe(hp);
  });
  it('wall_blast: hurts enemies near the bounce only', () => {
    const { g } = mk(['wall_blast']);
    const near = enemy(g, 1, 0); const far = enemy(g, 5, 3); const hp = near.hp;
    g.events.emit('wall', wallEv(g, 1, 0, 0));
    expect(near.hp).toBe(hp - 10);
    expect(far.hp).toBe(hp);
    g.events.emit('wall', { ...wallEv(g, 0, 0, 0) }); // no shot: no blast
    expect(near.hp).toBe(hp - 10);
  });
  it('counter_punch: interrupt hits +50%, stun +1 s', () => {
    const { g } = mk(['counter_punch']);
    expect(g.mods.stunAdd).toBe(1);
    expect(hitMul(g, hitEv(), { fx: 0, fz: 1 }, true).mul).toBeCloseTo(1.5);
    expect(hitMul(g, hitEv(), { fx: 0, fz: 1 }, false).mul).toBe(1);
  });
  it('overload: every 3rd kill of a shot refunds a charge', () => {
    const { g } = mk(['overload']);
    g.charges = 0;
    const kill = (): void => g.events.emit('kill', { shotId: 4, enemyId: 9, enemyDef: 'binh_son', x: 0, z: 0 });
    kill(); kill(); expect(g.charges).toBe(0);
    kill(); expect(g.charges).toBe(1);
    kill(); kill(); kill(); expect(g.charges).toBe(2);
  });
  it('giant_marble: first launch of a wave is big and breaks shields, then shrinks back', () => {
    const { g } = mk(['giant_marble']);
    const h = hero(g); const r0 = h.r;
    const launch = (shotId: number): void => g.events.emit('launch', { shotId, heroId: h.defId, bodyId: h.id, x: 0, z: 0, dirX: 1, dirZ: 0, speed: 10 });
    launch(1);
    expect(h.r).toBeCloseTo(r0 * 1.8); expect(g.shieldBreak.has(1)).toBe(true);
    g.events.emit('shotEnd', { shotId: 1, chain: 1, duration: 1, bounces: 0 });
    expect(h.r).toBeCloseTo(r0); expect(g.shieldBreak.has(1)).toBe(false);
    launch(2); expect(h.r).toBe(r0);
    g.events.emit('waveStart', { biome: 'san_thuong', wave: 2 });
    launch(3); expect(h.r).toBeCloseTo(r0 * 1.8);
  });
  it('chain_lightning: zaps the 2 nearest enemies on a wall bounce', () => {
    const { g } = mk(['chain_lightning']);
    const a = enemy(g, 1, 0); const b = enemy(g, 2, 0); const c = enemy(g, 4, 2); const hp = a.hp;
    g.events.emit('wall', wallEv(g));
    expect(a.hp).toBe(hp - 12); expect(b.hp).toBe(hp - 12); expect(c.hp).toBe(hp);
  });
  it('rebuild drops hooks of removed relics (no double effects)', () => {
    const { g, eng } = mk(['wall_blast']);
    eng.add('spring_pad');
    const near = enemy(g, 1, 0); const hp = near.hp;
    g.events.emit('wall', wallEv(g));
    expect(near.hp).toBe(hp - 10);
  });
});
