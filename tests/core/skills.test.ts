import { describe, expect, it } from 'vitest';
import type { Game } from '../../src/core/sim';
import type { Body } from '../../src/core/sim';
import { lineUp, newGame, place, record, run, runUntil } from '../helpers';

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

describe('hero skills', () => {
  it('pull_enemies: enemies near the path drift toward the hero', () => {
    const { g } = solo('capy');
    const e = still(g, 'binh_son', 0, 3.3);
    g.launch('capy', 1, 0, 0.5);
    run(g, 0.9);
    expect(e.z).toBeLessThan(3.3 - 0.4);
  });

  it('shockwave: pushes enemies away and bats enemy projectiles back', () => {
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
    const g = newGame(1, { squad: ['banh_quy', 'capy'], combat: true });
    const hero = g.heroBody('banh_quy')!; const o = g.heroBody('capy')!;
    o.vx = 5; o.vz = 0;
    g.skills.fire('bump', hero, { x: 0, z: 0, other: o });
    expect(o.vx).toBeCloseTo(7, 5);
  });

  it('curve: the heading bends about 25 degrees toward the centre line', () => {
    const { g, hero } = solo('hong_dao');
    place(hero, -6, 1.4);
    g.launch('hong_dao', 1, 0, 0);
    run(g, 0.9);
    const ang = (Math.atan2(hero.vz, hero.vx) * 180) / Math.PI;
    expect(ang).toBeLessThan(-22);
    expect(ang).toBeGreaterThan(-28);
  });

  it('slick_zone: a low-friction patch appears for 4 s', () => {
    const { g, hero } = solo('hong_dao');
    g.skills.fire('bump', hero, { x: 1, z: 1 });
    const z = g.world.zones.find((q) => q.kind === 'slick')!;
    expect(z.frictionMul).toBe(0.4);
    expect(z.life).toBe(4);
    run(g, 4.1);
    expect(g.world.zones.some((q) => q.kind === 'slick')).toBe(false);
  });

  it('backstab: a hit from behind does double damage and crits; from the front it does not', () => {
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

  it('all 16 effects are registered', async () => {
    const { SKILL_EFFECTS } = await import('../../src/core/heroes');
    const { data } = await import('../helpers');
    for (const h of data.heroes) for (const s of [h.launch, h.bump]) expect(SKILL_EFFECTS[s.effect], s.effect).toBeTypeOf('function');
    expect(Object.keys(SKILL_EFFECTS)).toHaveLength(16);
  });

  it('a chain of 3 different heroes fires 3 distinct skills', () => {
    const SQ: [string, string, string] = ['capy', 'hong_dao', 'com'];
    const g = newGame(1, { squad: SQ, combat: true });
    lineUp(g, SQ);
    const log = record(g, ['skill']);
    g.launch('capy', 1, 0, 0.8);
    runUntil(g, () => g.shots.size === 0, 8);
    const fx = new Set(log.map((l) => (l.e as { effect: string }).effect));
    expect(fx.has('pull_enemies')).toBe(true);
    expect(fx.has('slick_zone')).toBe(true);
    expect(fx.has('freeze_nova')).toBe(true);
  });
});
