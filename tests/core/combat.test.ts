import { describe, expect, it } from 'vitest';
import { slamDamage } from '../../src/core/combat/damage';
import { data, newGame, place, record, run, runUntil } from '../helpers';

const bal = data.balance;
const hpOf = (g: ReturnType<typeof newGame>): number => g.team.hp;

/** One hero 3 u left of an enemy on z = 1.4, enemy forced into `state` and held there. */
function duel(enemyId: string, state: 'windup' | 'cooldown' | 'recover', seed = 1) {
  const g = newGame(seed, { squad: ['capy'], combat: true });
  const hero = g.heroBody('capy')!;
  place(hero, -3, 1.4);
  const e = g.addEnemy(enemyId, 0, 1.4);
  const st = g.combat!.ai.get(e.id)!;
  st.state = state; st.t = 0; st.dur = 99; st.fx = -1; st.fz = 0;
  return { g, hero, e, st };
}

describe('interrupt', () => {
  it('fires only during windup and crits x1.5', () => {
    const w = duel('binh_son', 'windup');
    const logW = record(w.g, ['interrupt', 'damage']);
    w.g.launch('capy', 1, 0, 0.7);
    run(w.g, 1.2);
    expect(logW.some((l) => l.name === 'interrupt')).toBe(true);
    const dmg = logW.find((l) => l.name === 'damage')!.e as { dmg: number; crit: boolean };
    expect(dmg.crit).toBe(true);
    expect(w.st.state === 'stun' || w.st.state === 'cooldown').toBe(true);

    const c = duel('binh_son', 'cooldown');
    const logC = record(c.g, ['interrupt', 'damage']);
    c.g.launch('capy', 1, 0, 0.7);
    run(c.g, 1.2);
    expect(logC.some((l) => l.name === 'interrupt')).toBe(false);
    const d2 = logC.find((l) => l.name === 'damage')!.e as { dmg: number; crit: boolean };
    expect(d2.crit).toBe(false);
    // Same shot, same impact: crit hit is 1.5x the plain one (within rounding of the impact speed).
    expect(dmg.dmg / d2.dmg).toBeGreaterThan(1.4);
    expect(dmg.dmg / d2.dmg).toBeLessThan(1.6);
  });

  it('stuns for 1 s and asks for an 80 ms hit-stop', () => {
    const { g, st } = duel('binh_son', 'windup');
    const log = record(g, ['hitStop']);
    g.launch('capy', 1, 0, 0.7);
    expect(runUntil(g, () => st.state === 'stun', 1.2)).toBe(true);
    expect(st.dur).toBe(bal.combat.interrupt.stun);
    expect(log.some((l) => (l.e as { kind: string }).kind === 'interrupt')).toBe(true);
  });

  it('recover window takes +25% damage', () => {
    const a = duel('binh_son', 'cooldown'); const b = duel('binh_son', 'recover');
    const la = record(a.g, ['damage']); const lb = record(b.g, ['damage']);
    a.g.launch('capy', 1, 0, 0.7); b.g.launch('capy', 1, 0, 0.7);
    run(a.g, 1); run(b.g, 1);
    const da = (la[0]!.e as { dmg: number }).dmg; const db = (lb[0]!.e as { dmg: number }).dmg;
    expect(db / da).toBeGreaterThan(1.2); expect(db / da).toBeLessThan(1.3);
  });
});

describe('wall-slam and domino', () => {
  it('slams only at or above the threshold speed', () => {
    for (const [v, expectSlam] of [[10, true], [4.5, false]] as const) {
      const g = newGame(1, { squad: ['capy'], combat: true });
      const e = g.addEnemy('golem_nap_thung', g.world.w / 2 - 1.2, 0);
      const st = g.combat!.ai.get(e.id)!;
      st.state = 'cooldown'; st.dur = 99; st.knockShot = 7; st.knockChain = 3;
      e.knock = 0.6; e.vx = v; e.vz = 0;
      const log = record(g, ['wallSlam', 'damage']);
      run(g, 0.5);
      const slam = log.find((l) => l.name === 'wallSlam');
      expect(!!slam).toBe(expectSlam);
      if (slam) {
        const ev = slam.e as { dmg: number; shotId: number; speed: number };
        expect(ev.shotId).toBe(7); // attributed to the shot that caused the knock
        expect(ev.dmg).toBe(slamDamage(bal, ev.speed, 3));
      }
    }
  });

  it('domino propagates to the struck enemy and its knock', () => {
    const g = newGame(1, { squad: ['capy'], combat: true });
    const a = g.addEnemy('golem_nap_thung', 0, 0); const b = g.addEnemy('golem_nap_thung', 1.6, 0);
    for (const e of [a, b]) { const s = g.combat!.ai.get(e.id)!; s.state = 'cooldown'; s.dur = 99; }
    const sa = g.combat!.ai.get(a.id)!; sa.knockShot = 4; sa.knockChain = 2;
    a.knock = 0.6; a.vx = 14;
    const log = record(g, ['domino', 'damage']);
    run(g, 0.4);
    const dom = log.find((l) => l.name === 'domino');
    expect(dom).toBeTruthy();
    expect((dom!.e as { shotId: number }).shotId).toBe(4);
    expect(b.knock).toBeGreaterThan(0);
    expect(log.filter((l) => l.name === 'damage' && (l.e as { src: string }).src === 'domino')).toHaveLength(2);
  });
});

describe('fuse', () => {
  it('keeps ticking when knocked and explodes where it lands, hurting enemies too', () => {
    const g = newGame(1, { squad: ['capy'], combat: true });
    place(g.heroBody('capy')!, -5, 3);
    const f = g.addEnemy('phao_chay', 2, 0); const victim = g.addEnemy('binh_son', 3.2, 0);
    const vs = g.combat!.ai.get(victim.id)!; vs.state = 'cooldown'; vs.dur = 99;
    const st = g.combat!.ai.get(f.id)!;
    st.state = 'windup'; st.t = 0.2; st.dur = 1.5; st.locked = true;
    f.knock = 0.6; f.vx = 6;
    const log = record(g, ['attack', 'kill', 'damage']);
    run(g, 2.2);
    expect(log.some((l) => l.name === 'attack' && (l.e as { kind: string }).kind === 'fuse')).toBe(true);
    expect(g.body(f.id)).toBeUndefined();
    const blast = log.filter((l) => l.name === 'damage' && (l.e as { src: string }).src === 'blast');
    expect(blast.length).toBeGreaterThan(0);
  });
});

describe('team HP', () => {
  it('never drops below 0, ends the run once and blocks launches', () => {
    const g = newGame(1, { combat: true });
    const log = record(g, ['teamDown']);
    const heroes = ['capy', ...g.world.bodies.filter((b) => b.kind === 'hero').map((b) => b.defId)];
    const hs = heroes.slice(1).map((id) => g.heroBody(id)!);
    for (let i = 0; i < 20; i++) { g.combat!.damageTeam(200, hs[i % hs.length]!, 0, 0); run(g, 0.6); }
    expect(g.team.hp).toBe(0);
    expect(log).toHaveLength(1);
    expect(g.launch(hs[0]!.defId, 1, 0, 0.5)).toBe(false);
    g.reset();
    expect(g.team.hp).toBe(g.team.max);
    expect(g.combat!.over).toBe(false);
  });

  it('gives 0.5 s of i-frames per hero', () => {
    const g = newGame(1, { combat: true });
    const [h1, h2] = g.world.bodies.filter((b) => b.kind === 'hero') as [typeof g.world.bodies[0], typeof g.world.bodies[0]];
    const full = g.team.hp;
    expect(g.combat!.damageTeam(10, h1, 0, 0)).toBe(true);
    expect(g.combat!.damageTeam(10, h1, 0, 0)).toBe(false);
    expect(g.combat!.damageTeam(10, h2, 0, 0)).toBe(true);
    expect(hpOf(g)).toBe(full - 20);
    run(g, bal.combat.heroIframes + 0.05);
    expect(g.combat!.damageTeam(10, h1, 0, 0)).toBe(true);
  });

  it('walking contact does no damage, a dash does and knocks the hero', () => {
    const g = newGame(1, { squad: ['capy'], combat: true });
    const hero = g.heroBody('capy')!; place(hero, -1.5, 1.4);
    const e = g.addEnemy('binh_son', 0, 1.4);
    const st = g.combat!.ai.get(e.id)!;
    st.state = 'cooldown'; st.dur = 99;
    e.vx = -2; e.driven = true; // shoves into the hero without attacking
    run(g, 0.3);
    expect(g.team.hp).toBe(g.team.max);
    place(e, 0, 1.4); place(hero, -1.5, 1.4);
    st.state = 'attack'; st.t = 0; st.dur = 0.35; st.fx = -1; st.fz = 0; st.hitDone = false;
    run(g, 0.5);
    expect(g.team.hp).toBe(g.team.max - 10);
    expect(hero.x).toBeLessThan(-1.5);
  });
});

describe('golem shield', () => {
  it('blocks frontal hits and lets a backstab through', () => {
    const mk = (fromBehind: boolean) => {
      const g = newGame(1, { squad: ['capy', 'hong_dao'], combat: true });
      const shooter = g.heroBody('capy')!; const decoy = g.heroBody('hong_dao')!;
      const e = g.addEnemy('golem_nap_thung', 0, 1.4);
      const st = g.combat!.ai.get(e.id)!; st.state = 'cooldown'; st.dur = 99; st.fx = -1; st.fz = 0; st.locked = true; // faces the decoy side
      if (fromBehind) { place(decoy, -1.8, 1.4); place(shooter, 4.5, 1.4); } else { place(shooter, -3, 1.4); place(decoy, -2, -2.5); }
      const log = record(g, ['blocked', 'damage']);
      g.launch('capy', fromBehind ? -1 : 1, 0, 0.7);
      run(g, 0.6);
      return log;
    };
    const front = mk(false);
    expect(front.some((l) => l.name === 'blocked')).toBe(true);
    expect(front.some((l) => l.name === 'damage')).toBe(false);
    const back = mk(true);
    expect(back.some((l) => l.name === 'blocked')).toBe(false);
    expect(back.some((l) => l.name === 'damage')).toBe(true);
  });
});

describe('spit and waves', () => {
  it('Bùn Nhựa fires a projectile that hurts the team and leaves a puddle; a flying hero knocks it away', () => {
    const g = newGame(1, { squad: ['capy'], combat: true });
    const hero = g.heroBody('capy')!; place(hero, -4, 1.4);
    const e = g.addEnemy('bun_nhua', 0.5, 1.4);
    const st = g.combat!.ai.get(e.id)!;
    st.state = 'windup'; st.t = 0; st.dur = 0.1; st.fx = -1; st.fz = 0;
    expect(runUntil(g, () => g.combat!.projectiles.length > 0, 0.5)).toBe(true);
    expect(runUntil(g, () => g.team.hp < g.team.max, 2)).toBe(true);
    expect(g.team.hp).toBe(g.team.max - 6);
    expect(g.world.zones.some((z) => z.kind === 'goo')).toBe(true);

    const h = newGame(1, { squad: ['capy'], combat: true });
    const hb = h.heroBody('capy')!; place(hb, -4, 1.4);
    const e2 = h.addEnemy('bun_nhua', 0.5, 1.4);
    const s2 = h.combat!.ai.get(e2.id)!; s2.state = 'windup'; s2.t = 0; s2.dur = 0.1; s2.fx = -1; s2.fz = 0;
    place(hb, -3, 1.4, 6, 0);
    const log = record(h, ['deflect']);
    run(h, 1.2);
    expect(log.length).toBeGreaterThan(0);
    expect(h.team.hp).toBe(h.team.max);
  });

  it('sandbox waves spawn mixed enemies and replay identically', () => {
    const play = (): string => {
      const g = newGame(42, { combat: true, waves: true });
      run(g, 3);
      return g.hash();
    };
    const g = newGame(42, { combat: true, waves: true });
    run(g, 3);
    expect(g.snapshot().bodies.filter((b) => b.kind === 'enemy').length).toBeGreaterThanOrEqual(3);
    expect(g.snapshot().wave).toBe(1);
    expect(play()).toBe(play());
  });
});
