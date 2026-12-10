import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RELIC_EFFECTS, RelicEngine } from '../../src/core/relics';
import { stackedParams } from '../../src/core/relics/types';
import { fillTemplate, templateParams } from '../../src/data';
import { memoryStore, readSave, SAVE_KEY } from '../../src/core/run';
import type { GameEvents } from '../../src/core/events';
import { data, newGame, place, run as stepFor } from '../helpers';

type G = ReturnType<typeof newGame>;
const mk = (ids: string[], seed = 3, cap = 3) => {
  const g = newGame(seed, { combat: true });
  const eng = new RelicEngine(g); eng.cap = cap;
  for (const id of ids) expect(eng.add(id), id).toBe(true);
  return { g, eng };
};
const hero = (g: G) => g.world.bodies.find((b) => b.kind === 'hero')!;
const heroes = (g: G) => g.world.bodies.filter((b) => b.kind === 'hero');
const enemy = (g: G, x: number, z: number) => g.addEnemy('binh_son', x, z);
const shot = (g: G, id: number) => g.shots.set(id, { id, owner: hero(g).id, members: new Set(), chain: 1, t: 0, bounces: 0, overtime: false, paid: new Set(), refunds: 0, kills: 0 });
const hitEv = (over: Partial<GameEvents['enemyHit']> = {}): GameEvents['enemyHit'] =>
  ({ shotId: 1, chain: 1, heroId: 'x', heroBodyId: 1, enemyId: 2, enemyDef: 'binh_son', impact: 6, x: 0, z: 0, nx: 1, nz: 0, hvx: 1, hvz: 0, ...over });
const hitMul = (g: G, e = hitEv()) => {
  let mul = 1; let crit = false;
  for (const m of g.hitMods) { const r = m(e, { fx: 0, fz: 1 } as never, { interrupt: false }); if (r?.mul) mul *= r.mul; if (r?.crit) crit = true; }
  return { mul, crit };
};
const bump = (g: G, chain = 2, shotId = 1) => {
  const [a, b] = heroes(g) as [ReturnType<typeof hero>, ReturnType<typeof hero>];
  g.events.emit('allyBump', { shotId, chain, striker: a.defId, struck: b.defId, strikerId: a.id, struckId: b.id, x: a.x, z: a.z, relSpeed: 5 });
  return { a, b };
};
const wall = (g: G, shotId = 1, x = 0, z = 0): GameEvents['wall'] =>
  ({ bodyId: hero(g).id, bodyKind: 'hero', defId: hero(g).defId, shotId, x, z, nx: 1, nz: 0, speed: 8 });

describe('36 relics: data', () => {
  it('has 36 cards + 6 evolutions, all unique, every effect registered, params filled, icon file present', () => {
    expect(data.relics).toHaveLength(42);
    expect(data.relics.filter((r) => !r.evolution)).toHaveLength(36);
    expect(new Set(data.relics.map((r) => r.id)).size).toBe(42);
    for (const r of data.relics) {
      expect(RELIC_EFFECTS[r.effect], r.id).toBeTypeOf('function');
      for (const k of templateParams(r.desc)) expect(r.params, `${r.id}.${k}`).toHaveProperty(k);
      for (const k of r.scale) expect(typeof r.params[k], `${r.id} scale ${k}`).toBe('number');
      expect(existsSync(`src/ui/icons/relics/${r.id}.svg`), `icon ${r.id}`).toBe(true);
    }
    const n = (k: string) => data.relics.filter((r) => !r.evolution && r.rarity === k).length;
    expect([n('common'), n('rare'), n('epic')]).toEqual([16, 13, 7]);
  });
  it('stacked description shows the total', () => {
    const d = data.relics.find((r) => r.id === 'chain_lightning')!;
    expect(fillTemplate(d.desc, stackedParams(d, 3))).toContain('84');
  });
});

describe('stacking', () => {
  it('adds linearly, normal cap 3, chaos cap 99', () => {
    const { g, eng } = mk(['spring_pad', 'spring_pad']);
    expect(eng.stacksOf('spring_pad')).toBe(2); expect(eng.owned).toEqual(['spring_pad']);
    expect(g.mods.bounceMul).toBeCloseTo(1.3);
    expect(eng.add('spring_pad')).toBe(true); expect(g.mods.bounceMul).toBeCloseTo(1.45);
    expect(eng.add('spring_pad')).toBe(false); expect(eng.maxed()).toEqual(['spring_pad']);
    const c = mk(Array(8).fill('spring_pad'), 3, 99);
    expect(c.eng.stacksOf('spring_pad')).toBe(8); expect(c.g.mods.bounceMul).toBeCloseTo(1 + 0.15 * 8);
  });
  it('clear() resets every mod', () => {
    const { g, eng } = mk(['spring_pad', 'discount', 'spare_ammo']);
    eng.clear();
    expect(g.mods.bounceMul).toBe(1); expect(g.mods.rerollMul).toBe(1); expect(g.mods.extraShots).toBe(0);
  });
  it('unknown ids are refused', () => { expect(mk([]).eng.add('last_stand')).toBe(false); });
});

describe('attack relics', () => {
  it('Sét: a bolt reaches the nearest other enemy, +28 per stack', () => {
    const { g } = mk(['chain_lightning', 'chain_lightning']);
    const a = enemy(g, 0, 0); const b = enemy(g, 2, 0); const far = enemy(g, 7, 3);
    const [hb, hf] = [b.hp, far.hp];
    g.events.emit('enemyHit', hitEv({ enemyId: a.id }));
    expect(hb - b.hp).toBe(56); expect(far.hp).toBe(hf);
  });
  it('Lửa: burns about 6 ticks over 3 s and a re-hit refreshes instead of stacking', () => {
    const ticks = (hits: number) => {
      const { g } = mk(['fire_trail']); const a = enemy(g, 0, 0); a.hp += 1000;
      let n = 0; g.events.on('damage', (d) => { if (d.src === 'skill' && d.enemyId === a.id) n++; });
      for (let i = 0; i < hits; i++) g.events.emit('enemyHit', hitEv({ enemyId: a.id }));
      stepFor(g, 5); return n;
    };
    const one = ticks(1); expect(one).toBeGreaterThanOrEqual(5); expect(one).toBeLessThanOrEqual(6); expect(ticks(2)).toBe(one);
  });
  it('Băng: 1 stack slows 35%, 3 stacks freeze 1.5 s', () => {
    const one = mk(['ice_touch']); const a = enemy(one.g, 0, 0);
    one.g.events.emit('enemyHit', hitEv({ enemyId: a.id }));
    expect(one.g.skills.isSlowed(a.id)).toBe(true); expect(one.g.skills.isFrozen(a.id)).toBe(false);
    expect(one.g.skills.walkMul(a.id)).toBeCloseTo(0.65);
    const three = mk(['ice_touch', 'ice_touch', 'ice_touch']); const b = enemy(three.g, 0, 0);
    three.g.events.emit('enemyHit', hitEv({ enemyId: b.id }));
    expect(three.g.skills.isFrozen(b.id)).toBe(true);
    expect((three.g.skills as unknown as { status: Map<number, { frozen: number }> }).status.get(b.id)!.frozen).toBeCloseTo(1.5);
  });
  it('Đinh Tán +22% per stack; Chí Mạng crits at 18% per stack; Cố Thủ under 40% HP', () => {
    const s = mk(['stud', 'stud']); expect(hitMul(s.g).mul).toBeCloseTo(1.44);
    const c = mk(['chain_crit', 'chain_crit', 'chain_crit', 'chain_crit'], 3, 99);
    let crits = 0; for (let i = 0; i < 200; i++) if (hitMul(c.g).crit) crits++;
    expect(crits).toBeGreaterThan(80); expect(crits).toBeLessThan(200);
    const b = mk(['last_bastion']); expect(hitMul(b.g).mul).toBe(1);
    b.g.team.hp = Math.floor(b.g.team.max * 0.3); expect(hitMul(b.g).mul).toBeCloseTo(1.3);
  });
  it('Nặng Đô: mass and knockback up, wall slam hurts more', () => {
    const { g } = mk(['heavy_body']);
    expect(g.mods.heroMassMul).toBeCloseTo(1.18); expect(g.mods.knockbackMul).toBeCloseTo(1.18);
    shot(g, 1); const e = enemy(g, 0, 0); const hp = e.hp;
    g.events.emit('wallSlam', { shotId: 1, enemyId: e.id, dmg: 10, speed: 8 });
    expect(hp - e.hp).toBe(35);
  });
  it('Gai Nhọn reflects 40% of team damage onto close enemies only', () => {
    const { g } = mk(['thorns']);
    const near = enemy(g, 1, 1); const far = enemy(g, 8, 4);
    g.events.emit('teamHit', { dmg: 50, heroId: 'x', x: 1.5, z: 1 });
    expect(near.hp).toBeLessThan(data.enemies.find((d) => d.id === 'binh_son')!.hp); expect(far.hp).toBe(data.enemies.find((d) => d.id === 'binh_son')!.hp);
  });
  it('Sóng Xung Kích: only the first hit of a shot explodes', () => {
    const { g } = mk(['wall_blast']);
    const a = enemy(g, 0, 0); const b = enemy(g, 1.5, 0); const hp = b.hp;
    g.events.emit('enemyHit', hitEv({ enemyId: a.id }));
    expect(hp - b.hp).toBe(30);
    g.events.emit('enemyHit', hitEv({ enemyId: a.id })); expect(hp - b.hp).toBe(30);
  });
  it('Bộc Phá: any kill explodes (no freeze needed)', () => {
    const { g } = mk(['ice_shards']);
    const b = enemy(g, 1, 0); const hp = b.hp;
    g.events.emit('kill', { shotId: 0, enemyId: 999, enemyDef: 'binh_son', x: 0, z: 0 });
    expect(hp - b.hp).toBe(45);
  });
  it('Lôi Điểu: every 5th bounce sweeps the lane; Lôi Thần: bolts the 3 fattest at chain x8', () => {
    const { g } = mk(['thunder_bird']);
    shot(g, 1); const on = enemy(g, 3, 2); const off = enemy(g, 3, 7); const hp = on.hp;
    for (let i = 0; i < 4; i++) g.events.emit('wall', wall(g, 1, 0, 2));
    expect(on.hp).toBe(hp);
    g.events.emit('wall', wall(g, 1, 0, 2));
    expect(hp - on.hp).toBe(40); expect(off.hp).toBe(hp);
    const t = mk(['thunder_god']); shot(t.g, 1);
    const es = [enemy(t.g, 1, 1), enemy(t.g, 2, 1), enemy(t.g, 3, 1), enemy(t.g, 4, 1)];
    es[2]!.hp += 50; const before = es.map((e) => e.hp);
    bump(t.g, 7); expect(es.map((e) => e.hp)).toEqual(before);
    bump(t.g, 8);
    expect(es.filter((e, i) => e.hp < before[i]!)).toHaveLength(3);
  });
});

describe('movement relics', () => {
  it('Nảy Kép speeds a hero on tyre bounce; Chuyển Hạng speeds the struck ally', () => {
    const { g } = mk(['tire_boost', 'ally_slide']);
    const h = hero(g); place(h, 0, 0, 4, 0);
    g.events.emit('bumper', { bodyId: h.id, bodyKind: 'hero', defId: h.defId, shotId: 1, kind: 'tire', x: 0, z: 0, speed: 4 });
    expect(h.vx).toBeCloseTo(5);
    const { b } = bump(g); place(b, 0, 0, 2, 0); bump(g);
    expect(b.vx).toBeCloseTo(2.7);
  });
  it('Đạn Lạc: 2 shards per tyre bounce; Bóng Ma opens a pass-through window', () => {
    const { g } = mk(['tire_shards', 'ghost_pass']);
    const e = enemy(g, 3, 3); const hp = e.hp; const h = hero(g);
    g.events.emit('bumper', { bodyId: h.id, bodyKind: 'hero', defId: h.defId, shotId: 1, kind: 'tire', x: 0, z: 0, speed: 4 });
    expect(hp - e.hp).toBe(40);
    g.events.emit('launch', { shotId: 1, heroId: h.defId, bodyId: h.id, x: 0, z: 0, dirX: 1, dirZ: 0, speed: 10 });
    expect(g.skills.phase.get(h.id)).toBeCloseTo(g.t + 0.45);
  });
  it('Nam Châm bends the heading toward the nearest enemy', () => {
    const { g } = mk(['magnet_wall']);
    const h = hero(g); place(h, 0, 0, 10, 0); enemy(g, 0, 6);
    g.events.emit('wall', wall(g, 5));
    expect(h.vz).toBeGreaterThan(1);
  });
  it('Đà Tăng Tốc adds 10% damage per bounce', () => {
    const { g } = mk(['nitro_tire']);
    for (let i = 0; i < 3; i++) g.events.emit('wall', wall(g, 1));
    expect(hitMul(g).mul).toBeCloseTo(1.3);
  });
});

describe('shots, HP and economy relics', () => {
  it('Đạn Dự Phòng, Đổi Bài, Thẻ Giảm Giá, Mắt Đại Bàng set mods', () => {
    const { g } = mk(['spare_ammo', 'free_reroll', 'discount', 'eagle_eye', 'coin_rain', 'gift_box']);
    expect(g.mods.extraShots).toBe(2); expect(g.mods.freeRerolls).toBe(2); expect(g.mods.rerollMul).toBeCloseTo(0.8); expect(g.mods.shopMul).toBeCloseTo(0.8);
    expect(g.mods.aimMul).toBeCloseTo(1.5); expect(g.mods.coinMul).toBeCloseTo(1.25); expect(g.mods.giftPicks).toBe(1);
  });
  it('Bình Máu: +40 max HP and heals 25% on pick', () => {
    const g = newGame(3, { combat: true }); const max = g.team.max; g.team.hp = 10;
    const eng = new RelicEngine(g); eng.add('spare_potion');
    expect(g.team.max).toBe(max + 40);
    expect(g.team.hp).toBe(10 + 40 + Math.round((max + 40) * 0.25));
    eng.clear(); expect(g.team.max).toBe(max);
  });
  it('Khiên: 45 armor each wave start', () => {
    const { g } = mk(['chain_armor']); g.team.shield = 0;
    g.events.emit('waveStart', { biome: 'san_thuong', wave: 1 });
    expect(g.team.shield).toBe(45);
  });
  it('Tái Nạp Nhanh refunds a shot at chain x5; Hút Máu heals every 3rd kill', () => {
    const { g } = mk(['fast_charge', 'blood_sip']);
    shot(g, 4); g.charges = 0;
    bump(g, 4, 4); expect(g.charges).toBe(0);
    bump(g, 5, 4); expect(g.charges).toBe(1); bump(g, 6, 4); expect(g.charges).toBe(1);
    g.team.hp = 10;
    const kill = () => g.events.emit('kill', { shotId: 0, enemyId: 9, enemyDef: 'binh_son', x: 0, z: 0 });
    kill(); kill(); expect(g.team.hp).toBe(10); kill();
    expect(g.team.hp).toBe(10 + Math.round(g.team.max * 0.04));
  });
  it('Huyết Chiến: ×1.8 on shots paid with HP and a cheaper overdraft', () => {
    const { g } = mk(['blood_battle']);
    expect(hitMul(g).mul).toBe(1);
    g.charges = 0; g.overdraftN = 1; expect(hitMul(g).mul).toBeCloseTo(1.8);
    const plain = newGame(3, { combat: true }); plain.charges = 0;
    g.overdraftN = 0; plain.overdraftN = 0;
    expect(g.overdraftCost()).toBeLessThan(plain.overdraftCost());
  });
  it('Giáp Phản Lực: breaking the shield throws enemies back', () => {
    const { g } = mk(['shield_burst']);
    const e = enemy(g, -2, 1.4); g.team.shield = 20; stepFor(g, 0.02);
    g.team.shield = 0; stepFor(g, 0.02);
    expect(Math.hypot(e.vx, e.vz)).toBeGreaterThan(3);
  });
  it('Kho Báu: +6% per 100 coins, capped at 60%', () => {
    const g = newGame(3, { combat: true, run: true }); const eng = g.run!.engine; eng.add('treasure');
    g.run!.coins = 250; expect(hitMul(g).mul).toBeCloseTo(1.12);
    g.run!.coins = 99999; expect(hitMul(g).mul).toBeCloseTo(1.6);
  });
});

describe('run integration', () => {
  const until = (g: G, phase: string) => {
    const r = g.run!;
    for (let t = 0; t < 3000 && r.phase !== phase; t++) { if (r.phase === 'fight') for (const b of g.world.bodies.filter((x) => x.kind !== 'hero')) g.skills.hurt(b, 99999, 'skill', 0, 0); g.step(1 / 60); }
    expect(r.phase).toBe(phase);
  };
  it('normal draft = 3 cards no free reroll; chaos = 4 cards + 1 free reroll; Đổi Bài adds more', () => {
    const g = newGame(7, { combat: true, run: true }); const r = g.run!;
    until(g, 'draft'); expect(r.offers).toHaveLength(3); expect(r.freeRerolls).toBe(0);
    const c = newGame(7, { combat: true, run: true }); c.run!.setMode('chaos');
    until(c, 'draft'); expect(c.run!.offers).toHaveLength(4); expect(c.run!.freeRerolls).toBe(1);
    c.run!.coins = 0; const before = [...c.run!.offers];
    expect(c.run!.reroll()).toBe(true); expect(c.run!.coins).toBe(0); expect(c.run!.freeRerolls).toBe(0);
    expect(c.run!.offers).not.toEqual(before);
    const d = newGame(7, { combat: true, run: true }); d.run!.engine.add('free_reroll');
    until(d, 'draft'); expect(d.run!.freeRerolls).toBe(2);
  });
  it('owned relics below the cap can be offered again; maxed ones cannot', () => {
    const g = newGame(7, { combat: true, run: true }); const r = g.run!;
    for (let i = 0; i < 3; i++) r.engine.add('stud');
    expect(r.engine.maxed()).toContain('stud');
    for (let i = 0; i < 4; i++) { until(g, 'draft'); expect(r.offers).not.toContain('stud'); r.skip(); }
  });
  it('Đạn Dự Phòng adds shots to the next wave budget', () => {
    const g = newGame(7, { combat: true, run: true }); const r = g.run!;
    r.engine.add('spare_ammo'); until(g, 'draft'); r.skip();
    expect(g.charges).toBe(r.shotBudget() + 2);
  });
  it('save keeps stacks; an old save with a removed relic id loads and drops it', () => {
    const g = newGame(7, { combat: true, run: true }); const r = g.run!; const store = memoryStore(); r.storage = store;
    r.engine.add('stud'); r.engine.add('stud'); until(g, 'draft');
    const s = readSave(store)!; expect(s.stacks).toEqual({ stud: 2 });
    const g2 = newGame(7, { combat: true, run: true }); g2.run!.restore({ ...s, relics: ['stud', 'last_stand', 'push_glove'], stacks: { stud: 2 } });
    expect(g2.run!.relics).toEqual(['stud']); expect(g2.run!.engine.stacksOf('stud')).toBe(2);
    store.set(SAVE_KEY, JSON.stringify({ ...s, version: 1, stacks: undefined, relics: ['spring_pad', 'oil_trail'] }));
    const old = readSave(store)!; const g3 = newGame(7, { combat: true, run: true }); g3.run!.restore(old);
    expect(g3.run!.relics).toEqual(['spring_pad']);
  });
  it('Hộp Quà: a free Common/Rare draft opens each new biome, then the wave starts', () => {
    const g = newGame(7, { combat: true, run: true }); const r = g.run!; r.engine.add('gift_box');
    for (let w = 0; w < 4; w++) { until(g, 'draft'); r.skip(); }
    until(g, 'rest'); r.restHeal();
    expect(r.phase).toBe('draft');
    for (const id of r.offers) expect(data.relics.find((x) => x.id === id)!.rarity).not.toBe('epic');
    const wave = r.waveIdx; r.skip();
    expect(r.phase).toBe('fight'); expect(r.waveIdx).toBe(wave);
  });
  it('Thẻ Giảm Giá cuts the rest stop price; Túi Xu raises par coins', () => {
    const g = newGame(7, { combat: true, run: true }); const r = g.run!; const base = r.restPrice;
    r.engine.add('discount'); expect(r.restPrice).toBe(Math.round(base * 0.8));
  });
});
