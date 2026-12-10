import { afterEach, describe, expect, it } from 'vitest';
import type { Game } from '../../src/core/sim';
import type { Body } from '../../src/core/sim';
import { data, lineUp, newGame, place, record, run, runUntil } from '../helpers';

type Rec = ReturnType<typeof record>;
const sum = (log: Rec, enemyId?: number): number =>
  log.filter((l) => l.name === 'damage' && (enemyId === undefined || (l.e as { enemyId: number }).enemyId === enemyId))
    .reduce((n, l) => n + (l.e as { dmg: number }).dmg, 0);

/** Enemy held still (cooldown) so it never attacks or walks; `face` = facing x. */
function still(g: Game, id: string, x: number, z: number, face = -1): Body {
  const e = g.addEnemy(id, x, z);
  const st = g.combat!.ai.get(e.id)!;
  st.state = 'cooldown'; st.t = 0; st.dur = 999; st.fx = face; st.fz = 0; st.locked = true;
  return e;
}
const solo = (id: string, seed = 1): { g: Game; hero: Body } => {
  const g = newGame(seed, { squad: [id], combat: true });
  const hero = g.heroBody(id)!;
  place(hero, -3, 1.4);
  return { g, hero };
};

/** Swap one skill slot of a hero for the test; restored after each test. Lets the retired kits keep their effect tests. */
const restore: (() => void)[] = [];
afterEach(() => { for (const f of restore.splice(0)) f(); });
function kit(id: string, slot: 'launch' | 'bump', effect: string, params: Record<string, number | boolean>): void {
  const def = data.heroes.find((h) => h.id === id)!;
  const old = def[slot];
  def[slot] = { effect, params, desc: '' };
  restore.push(() => { def[slot] = old; });
}

describe('hero skills', () => {
  it('pull_enemies: enemies near the path drift toward the hero', () => {
    kit('capy', 'launch', 'pull_enemies', { radius: 2.4, force: 9 });
    const { g } = solo('capy');
    const e = still(g, 'binh_son', 0, 3.3);
    g.launch('capy', 1, 0, 0.5);
    run(g, 0.9);
    expect(e.z).toBeLessThan(3.3 - 0.4);
  });

  it('shockwave: pushes enemies away and bats enemy projectiles back', () => {
    kit('capy', 'bump', 'shockwave', { radius: 2.6, force: 9, reflectProjectiles: true });
    const { g, hero } = solo('capy');
    place(hero, 0, 0);
    const e = still(g, 'binh_son', 1.5, 0);
    g.combat!.projectiles.push({ id: 900, x: -1, z: 0, vx: 4, vz: 0, r: 0.28, dmg: 5, def: 'bun_nhua', deflected: false, shotId: 0, chain: 0, life: 5 });
    g.skills.fire('bump', hero, { x: 0, z: 0 });
    run(g, 0.3);
    expect(e.x).toBeGreaterThan(2.2);
    const p = g.combat!.projectiles[0]!;
    expect(p.deflected).toBe(true);
    expect(p.vx).toBeLessThan(0);
  });

  it('pierce_first: first hit keeps the hero fast and shoves the enemy harder', () => {
    const go = (armed: boolean) => {
      const { g, hero } = solo('banh_quy');
      const e = still(g, 'binh_son', 0, 1.4);
      g.launch('banh_quy', 1, 0, 0.7);
      if (!armed) g.skills.arms.length = 0;
      runUntil(g, () => e.knock > 0, 2);
      run(g, 0.05);
      return { hv: Math.hypot(hero.vx, hero.vz), ev: Math.hypot(e.vx, e.vz) };
    };
    const a = go(true); const b = go(false);
    expect(a.hv).toBeGreaterThan(b.hv * 1.4);
    expect(a.ev).toBeGreaterThan(b.ev * 1.4);
  });

  it('ally_speed_boost: the striker flies 40% faster', () => {
    kit('banh_quy', 'bump', 'ally_speed_boost', { pct: 40 });
    const g = newGame(1, { squad: ['banh_quy', 'capy'], combat: true });
    const hero = g.heroBody('banh_quy')!; const o = g.heroBody('capy')!;
    o.vx = 5; o.vz = 0;
    g.skills.fire('bump', hero, { x: 0, z: 0, other: o });
    expect(o.vx).toBeCloseTo(7, 5);
  });

  it('curve: the heading bends about 25 degrees toward the centre line', () => {
    kit('hong_dao', 'launch', 'curve', { deg: 25 });
    const { g, hero } = solo('hong_dao');
    place(hero, -6, 1.4);
    g.launch('hong_dao', 1, 0, 0);
    run(g, 0.9);
    const ang = (Math.atan2(hero.vz, hero.vx) * 180) / Math.PI;
    expect(ang).toBeLessThan(-22);
    expect(ang).toBeGreaterThan(-28);
  });

  it('slick_zone: a low-friction patch appears for 4 s', () => {
    kit('hong_dao', 'bump', 'slick_zone', { radius: 2, duration: 4, frictionMul: 0.4 });
    const { g, hero } = solo('hong_dao');
    g.skills.fire('bump', hero, { x: 1, z: 1 });
    const z = g.world.zones.find((q) => q.kind === 'slick')!;
    expect(z.frictionMul).toBe(0.4);
    expect(z.life).toBe(4);
    run(g, 4.1);
    expect(g.world.zones.some((q) => q.kind === 'slick')).toBe(false);
  });

  it('backstab: a hit from behind does double damage and crits; from the front it does not', () => {
    kit('muc', 'launch', 'backstab', { mul: 2 });
    const go = (face: number) => {
      const { g } = solo('muc');
      still(g, 'binh_son', 0, 1.4, face);
      const log = record(g, ['damage']);
      g.launch('muc', 1, 0, 0.6);
      run(g, 0.6);
      return { total: sum(log), crit: log.some((l) => (l.e as { crit: boolean }).crit) };
    };
    const back = go(1); const front = go(-1);
    expect(back.crit).toBe(true);
    expect(front.crit).toBe(false);
    expect(back.total / front.total).toBeGreaterThan(1.9);
    expect(back.total / front.total).toBeLessThan(2.1);
  });

  it('next_hit_double: the next hit within the window deals double, the one after does not', () => {
    kit('muc', 'launch', 'backstab', { mul: 2 });
    kit('muc', 'bump', 'next_hit_double', { window: 1.5 });
    const go = (armed: boolean) => {
      const { g, hero } = solo('muc');
      still(g, 'binh_son', 0, 1.4);
      if (armed) g.skills.fire('bump', hero, { x: hero.x, z: hero.z });
      const log = record(g, ['damage']);
      g.launch('muc', 1, 0, 0.6);
      run(g, 0.6);
      return sum(log);
    };
    // launch skill backstab is armed too, but the enemy faces the hero, so only the bump matters
    expect(go(true) / go(false)).toBeGreaterThan(1.9);
    expect(go(true) / go(false)).toBeLessThan(2.1);
    const { g, hero } = solo('muc');
    g.skills.fire('bump', hero, { x: 0, z: 0 });
    run(g, 1.6);
    expect(g.skills.arms.length).toBe(0);
  });

  it('frost_trail: leaves frost patches that slow enemies standing in them', () => {
    kit('com', 'launch', 'frost_trail', { slowPct: 40, duration: 3 });
    const { g } = solo('com');
    g.launch('com', 1, 0, 0.5);
    run(g, 0.8);
    const frost = g.world.zones.filter((z) => z.kind === 'frost');
    expect(frost.length).toBeGreaterThanOrEqual(3);
    const f = frost[0]!;
    const e = still(g, 'binh_son', f.x, f.z + 0.1);
    run(g, 0.05);
    expect(g.skills.isSlowed(e.id)).toBe(true);
    expect(g.skills.walkMul(e.id)).toBeCloseTo(0.6, 5);
  });

  it('freeze_nova: freezes enemies in range for 3 s, cancels their attack, they thaw after', () => {
    kit('com', 'bump', 'freeze_nova', { radius: 2, duration: 3 });
    const { g, hero } = solo('com');
    const e = still(g, 'binh_son', 1, 1.4);
    const far = still(g, 'binh_son', 5, -2);
    const st = g.combat!.ai.get(e.id)!;
    st.state = 'windup'; st.dur = 0.5; st.t = 0.1;
    g.skills.fire('bump', hero, { x: 0, z: 1.4 });
    run(g, 0.1);
    expect(g.skills.isFrozen(e.id)).toBe(true);
    expect(g.skills.isFrozen(far.id)).toBe(false);
    expect(st.state).toBe('cooldown');
    expect(g.snapshot().bodies.find((b) => b.id === e.id)!.frozen).toBe(true);
    run(g, 3);
    expect(g.skills.isFrozen(e.id)).toBe(false);
  });

  it('no_wall_loss: the first 3 wall bounces keep speed, the 4th does not', () => {
    kit('tia', 'launch', 'no_wall_loss', { bounces: 3 });
    const { g, hero } = solo('tia');
    place(hero, 0, 0);
    const log = record(g, ['wall']);
    g.launch('tia', 1, 0, 1);
    const ratios: number[] = [];
    g.events.on('wall', (e) => { const sp = Math.hypot(hero.vx, hero.vz); ratios.push(sp / e.speed); });
    // keep bouncing between the left and right walls
    runUntil(g, () => ratios.length >= 4, 6);
    expect(log.length).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < 3; i++) expect(ratios[i]).toBeGreaterThan(0.99);
    expect(ratios[3]).toBeLessThan(0.95);
  });

  it('lightning_link: enemies on the line between the other two heroes take damage', () => {
    kit('tia', 'bump', 'lightning_link', { dmg: 14, width: 0.5 });
    const g = newGame(1, { squad: ['tia', 'capy', 'muc'], combat: true });
    const tia = g.heroBody('tia')!;
    place(g.heroBody('capy')!, -2, 0); place(g.heroBody('muc')!, 2, 0); place(tia, 0, -2.5);
    const on = still(g, 'binh_son', 0, 0.2);
    const off = still(g, 'binh_son', 0, 2.2);
    const log = record(g, ['damage']);
    g.skills.fire('bump', tia, { x: 0, z: -2.5 });
    expect(sum(log, on.id)).toBe(14);
    expect(sum(log, off.id)).toBe(0);
  });

  it('immune_slow: goo does not slow Bọ Cánh Cứng, but slows others', () => {
    kit('bo_dong', 'launch', 'immune_slow', {});
    const dist = (id: string, goo: boolean) => {
      const { g, hero } = solo(id);
      place(hero, -4, 0);
      if (goo) g.addZone({ kind: 'goo', x: 0, z: 0, r: 20, speedMul: 0.6, frictionMul: 3, life: 99 });
      g.launch(id, 1, 0, 0.35);
      run(g, 0.2);
      const x0 = hero.x;
      run(g, 1.2);
      return hero.x - x0;
    };
    // wall is 6+ units away, so no bounce within 1.4 s at this power
    expect(dist('bo_dong', true) / dist('bo_dong', false)).toBeGreaterThan(0.98);
    expect(dist('capy', true) / dist('capy', false)).toBeLessThan(0.85);
  });

  it('spring_pad: the striker rebounds 1.8x faster and the squad gets a 20 shield that soaks damage', () => {
    const g = newGame(1, { squad: ['bo_dong', 'capy'], combat: true });
    const pad = g.heroBody('bo_dong')!; const o = g.heroBody('capy')!;
    o.vx = 4; o.vz = 0;
    g.skills.fire('bump', pad, { x: 0, z: 0, other: o });
    expect(o.vx).toBeCloseTo(7.2, 5);
    expect(g.team.shield).toBe(20);
    const hp = g.team.hp;
    g.combat!.damageTeam(15, pad, 0, 0);
    expect(g.team.hp).toBe(hp);
    expect(g.team.shield).toBe(5);
    expect(g.snapshot().team.shield).toBe(5);
  });

  it('blast_first: the first hit explodes for 15 in 1.8 u, only once', () => {
    kit('gau_do', 'launch', 'blast_first', { radius: 1.8, dmg: 15 });
    const { g } = solo('gau_do');
    const a = still(g, 'binh_son', 0, 1.4);
    const b = still(g, 'binh_son', 0.9, 2.5);
    const far = still(g, 'binh_son', -4, -2.5);
    const log = record(g, ['damage']);
    g.launch('gau_do', 1, 0, 0.7);
    run(g, 1);
    const blasts = log.filter((l) => (l.e as { src: string }).src === 'blast');
    expect(blasts.map((l) => (l.e as { enemyId: number }).enemyId).sort()).toEqual([a.id, b.id].sort());
    expect(blasts.every((l) => (l.e as { dmg: number }).dmg === 15)).toBe(true);
    expect(sum(log, far.id)).toBe(0);
  });

  it('delayed_bomb: goes off after 1 s for 25 in 2 u, not before', () => {
    const { g, hero } = solo('gau_do');
    const e = still(g, 'binh_son', 1, 1.4);
    const log = record(g, ['damage', 'skill']);
    g.skills.fire('bump', hero, { x: 0, z: 1.4 });
    run(g, 0.9);
    expect(sum(log, e.id)).toBe(0);
    run(g, 0.2);
    expect(sum(log, e.id)).toBe(25);
    expect(log.some((l) => (l.e as { effect?: string }).effect === 'delayed_bomb_boom')).toBe(true);
  });

  it('all 29 effects are registered', async () => {
    const { SKILL_EFFECTS } = await import('../../src/core/heroes');
    const { data } = await import('../helpers');
    for (const h of data.heroes) for (const s of [h.launch, h.bump]) expect(SKILL_EFFECTS[s.effect], s.effect).toBeTypeOf('function');
    expect(Object.keys(SKILL_EFFECTS)).toHaveLength(29);
  });

  it('a chain of 3 different heroes fires 3 distinct skills', () => {
    const SQ: [string, string, string] = ['capy', 'hong_dao', 'com'];
    const g = newGame(1, { squad: SQ, combat: true });
    lineUp(g, SQ);
    const log = record(g, ['skill']);
    g.launch('capy', 1, 0, 0.8);
    runUntil(g, () => g.shots.size === 0, 8);
    const fx = new Set(log.map((l) => (l.e as { effect: string }).effect));
    expect(fx.has('armor_stun')).toBe(true);
    expect(fx.has('heal_cleanse')).toBe(true);
    expect(fx.has('tongue_pull')).toBe(true);
  });

  // ---------- v2 kits ----------

  it('armor_stun (Capy): 25 shield on launch; the first enemy hit is stunned 0.8 s', () => {
    const { g } = solo('capy');
    const e = still(g, 'binh_son', 0, 1.4);
    const st = g.combat!.ai.get(e.id)!;
    g.launch('capy', 1, 0, 0.7);
    expect(g.team.shield).toBe(25);
    expect(runUntil(g, () => st.state === 'stun', 1.5)).toBe(true);
    expect(st.dur).toBe(0.8);
  });

  it('cushion (Capy): the striker rebounds 30% harder, squad +15 shield', () => {
    const g = newGame(1, { squad: ['capy', 'tia'], combat: true });
    const o = g.heroBody('tia')!; o.vx = 5; o.vz = 0;
    g.skills.fire('bump', g.heroBody('capy')!, { x: 0, z: 0, other: o });
    expect(o.vx).toBeCloseTo(6.5, 5);
    expect(g.team.shield).toBe(15);
  });

  it('pierce_first (Shiba): ignores a frontal shield and shoves 45% harder', () => {
    const { g } = solo('banh_quy');
    const e = still(g, 'golem_nap_thung', 0, 1.4, -1);
    const log = record(g, ['blocked', 'damage']);
    g.launch('banh_quy', 1, 0, 0.7);
    run(g, 0.6);
    expect(log.some((l) => l.name === 'blocked')).toBe(false);
    expect(sum(log, e.id)).toBeGreaterThan(0);
    expect(data.heroes.find((h) => h.id === 'banh_quy')!.launch.params.knockbackPct).toBe(45);
  });

  it('aim_ally (Shiba): the striker turns to the nearest enemy inside 45 degrees, speed kept; one outside is ignored', () => {
    const g = newGame(1, { squad: ['banh_quy', 'tia'], combat: true });
    const o = g.heroBody('tia')!; const hero = g.heroBody('banh_quy')!;
    place(o, 0, 0, 5, 0);
    still(g, 'binh_son', 3, 1.5); // ~26.6 degrees
    g.skills.fire('bump', hero, { x: 0, z: 0, other: o });
    expect(Math.hypot(o.vx, o.vz)).toBeCloseTo(5, 5);
    expect((Math.atan2(o.vz, o.vx) * 180) / Math.PI).toBeCloseTo(26.565, 2);
    const g2 = newGame(1, { squad: ['banh_quy', 'tia'], combat: true });
    const o2 = g2.heroBody('tia')!;
    place(o2, 0, 0, 5, 0);
    still(g2, 'binh_son', 1, 3); // ~71 degrees
    g2.skills.fire('bump', g2.heroBody('banh_quy')!, { x: 0, z: 0, other: o2 });
    expect(o2.vz).toBe(0);
  });

  it('heal_chain (Axolotl): chain x3 heals 5% max HP, once per shot', () => {
    const { g, hero } = solo('hong_dao');
    g.team.hp -= 40; const hp = g.team.hp; const gain = Math.round(g.team.max * 0.05);
    g.launch('hong_dao', 1, 0, 0.5);
    const before = g.team.hp;
    g.events.emit('chain', { shotId: hero.shotId, chain: 2 });
    expect(g.team.hp).toBe(before);
    g.events.emit('chain', { shotId: hero.shotId, chain: 3 });
    expect(g.team.hp).toBe(before + gain);
    g.events.emit('chain', { shotId: hero.shotId, chain: 4 });
    expect(g.team.hp).toBe(before + gain);
    expect(hp).toBeGreaterThan(0);
  });

  it('heal_cleanse (Axolotl): +18 team HP, capped at max', () => {
    const { g, hero } = solo('hong_dao');
    g.team.hp = g.team.max - 30;
    g.skills.fire('bump', hero, { x: 0, z: 0 });
    expect(g.team.hp).toBe(g.team.max - 12);
    g.skills.fire('bump', hero, { x: 0, z: 0 });
    expect(g.team.hp).toBe(g.team.max);
  });

  it('data: Axolotl deals 15% less on direct hits', () => {
    expect(data.heroes.find((h) => h.id === 'hong_dao')!.stats.dmgMul).toBe(0.85);
    const dmg = (id: string) => {
      const { g } = solo(id); still(g, 'binh_son', 0, 1.4);
      const log = record(g, ['damage']); g.launch(id, 1, 0, 0.6); run(g, 0.5); return sum(log);
    };
    kit('hong_dao', 'launch', 'curve', { deg: 0 });
    const base = dmg('hong_dao');
    const def = data.heroes.find((h) => h.id === 'hong_dao')!;
    const keep = def.stats.dmgMul; def.stats.dmgMul = 1;
    const full = dmg('hong_dao'); def.stats.dmgMul = keep;
    expect(base / full).toBeGreaterThan(0.8); expect(base / full).toBeLessThan(0.9);
  });

  it('phase_through (Mèo Đen): passes through a normal enemy for 0.35 s, still hurts it, then collides again', () => {
    const { g, hero } = solo('muc');
    const near = still(g, 'binh_son', -1.8, 1.4);
    const log = record(g, ['damage']);
    g.launch('muc', 1, 0, 0.6);
    expect(g.skills.isPhasing(hero)).toBe(true);
    run(g, 0.3);
    expect(hero.x).toBeGreaterThan(near.x);
    expect(hero.vx).toBeGreaterThan(0);
    expect(sum(log, near.id)).toBeGreaterThan(0);
    expect(near.knock).toBe(0); // no collision response
    run(g, 0.1);
    expect(g.skills.isPhasing(hero)).toBe(false);
    const wall = still(g, 'binh_son', hero.x + 0.9, hero.z);
    run(g, 0.3);
    expect(wall.knock).toBeGreaterThan(0);
  });

  it('tempo (Mèo Đen): striker +40% speed and chain +1', () => {
    const g = newGame(1, { squad: ['muc', 'banh_quy'], combat: true });
    const hero = g.heroBody('muc')!; const o = g.heroBody('banh_quy')!;
    place(o, -3, 1.4); g.launch('banh_quy', 1, 0, 0.5);
    const sp = Math.hypot(o.vx, o.vz); const chain = g.shots.get(o.shotId)!.chain;
    g.skills.fire('bump', hero, { x: 0, z: 0, other: o });
    expect(Math.hypot(o.vx, o.vz)).toBeCloseTo(sp * 1.4, 5);
    expect(g.shots.get(o.shotId)!.chain).toBe(chain + 1);
  });

  it('spring_stack (Ếch Xanh): first hit at 80%, +12% per bounce, capped at 5 stacks (x1.6)', () => {
    const { g, hero } = solo('com');
    g.launch('com', 1, 0, 1);
    expect(g.skills.hitScale.get(hero.id)).toBeCloseTo(0.8, 5);
    let n = 0; g.events.on('wall', (e) => { if (e.bodyId === hero.id) n++; });
    runUntil(g, () => n >= 1, 4);
    expect(g.skills.hitScale.get(hero.id)).toBeCloseTo(1.12, 5);
    runUntil(g, () => n >= 7 || g.shots.size === 0, 8);
    if (n >= 6) expect(g.skills.hitScale.get(hero.id)).toBeCloseTo(1.6, 5);
    expect(g.skills.hitScale.get(hero.id) ?? 1.6).toBeLessThanOrEqual(1.6 + 1e-9);
  });

  it('tongue_pull (Ếch Xanh): the nearest enemy is yanked toward the frog', () => {
    const { g, hero } = solo('com');
    place(hero, 0, 0);
    const e = still(g, 'binh_son', 4, 0);
    g.skills.fire('bump', hero, { x: 0, z: 0 });
    run(g, 0.3);
    expect(e.x).toBeLessThan(3.2);
  });

  it('every_n_zap (Rái Cá): every 2nd contact zaps the nearest enemy for 32', () => {
    const { g, hero } = solo('tia');
    place(hero, 0, 0);
    const e = still(g, 'binh_son', 0, -2.5); e.hp = 999;
    let walls = 0; // contacts: walls and tyres both count
    g.events.on('wall', (ev) => { if (ev.bodyId === hero.id) walls++; });
    g.events.on('bumper', (ev) => { if (ev.bodyId === hero.id) walls++; });
    const log = record(g, ['damage']);
    const zaps = () => log.filter((l) => (l.e as { src: string; dmg: number }).src === 'skill' && (l.e as { dmg: number }).dmg === 32).length;
    g.launch('tia', 1, 0, 1);
    runUntil(g, () => walls >= 1, 4); expect(zaps()).toBe(0);
    runUntil(g, () => walls >= 2, 4); expect(zaps()).toBe(1);
    runUntil(g, () => walls >= 3, 4); expect(zaps()).toBe(1);
    runUntil(g, () => walls >= 4, 4); expect(zaps()).toBe(2);
  });

  it('tether_zap (Rái Cá): a 0.6 s bolt to the striker burns crossing enemies once', () => {
    const g = newGame(1, { squad: ['tia', 'capy'], combat: true });
    const tia = g.heroBody('tia')!; const o = g.heroBody('capy')!;
    place(tia, -2, 0); place(o, 2, 0);
    const on = still(g, 'binh_son', 0, 0.1); const off = still(g, 'binh_son', 0, 2.5);
    const log = record(g, ['damage']);
    g.skills.fire('bump', tia, { x: -2, z: 0, other: o });
    run(g, 0.3);
    expect(sum(log, on.id)).toBe(14);
    run(g, 1);
    expect(sum(log, on.id)).toBe(14);
    expect(sum(log, off.id)).toBe(0);
    expect(g.skills.arms.length).toBe(0);
  });

  it('reflect_pierce (Bọ Cánh Cứng): bats projectiles back and ignores a frontal shield', () => {
    const { g, hero } = solo('bo_dong');
    place(hero, 0, 0);
    g.launch('bo_dong', 1, 0, 0.3);
    g.combat!.projectiles.push({ id: 901, x: hero.x + 1.0, z: hero.z, vx: -3, vz: 0, r: 0.28, dmg: 5, def: 'bun_nhua', deflected: false, shotId: 0, chain: 0, life: 5 });
    run(g, 0.1);
    expect(g.combat!.projectiles[0]?.deflected).toBe(true);
    const s2 = solo('bo_dong'); const e = still(s2.g, 'golem_nap_thung', 0, 1.4, -1);
    const log = record(s2.g, ['blocked', 'damage']);
    s2.g.launch('bo_dong', 1, 0, 0.7); run(s2.g, 0.6);
    expect(log.some((l) => l.name === 'blocked')).toBe(false);
    expect(sum(log, e.id)).toBeGreaterThan(0);
  });

  it('mini_bombs (Gấu Trúc Đỏ): 2 bombs along the path, each goes off 0.6 s after it drops', () => {
    const { g } = solo('gau_do');
    const log = record(g, ['skill']);
    g.launch('gau_do', 1, 0, 0.8);
    run(g, 0.5);
    const drops = () => log.filter((l) => (l.e as { effect: string }).effect === 'delayed_bomb' && (l.e as { slot: string }).slot === 'launch');
    const booms = () => log.filter((l) => (l.e as { effect: string }).effect === 'delayed_bomb_boom');
    expect(drops().length).toBeGreaterThanOrEqual(1);
    run(g, 3);
    expect(drops()).toHaveLength(2);
    expect(booms()).toHaveLength(2);
    expect(booms()[0]!.t - drops()[0]!.t).toBeCloseTo(0.6, 1);
  });
});
