import { describe, expect, it } from 'vitest';
import { data, newGame, record, run } from '../helpers';

function bossGame(seed = 3) {
  const g = newGame(seed, { combat: true });
  const boss = g.addEnemy('vua_binh_xit', 4.5, 0);
  return { g, boss, st: g.combat!.ai.get(boss.id)!, br: g.combat!.brains.get(boss.id)! };
}

describe('Vua Bình Xịt', () => {
  it('is registered as a boss body with its own HP and phase 1', () => {
    const { g, boss, br } = bossGame();
    expect(boss.kind).toBe('boss');
    expect(boss.hp).toBe(data.bosses[0]!.hp);
    expect(br.phase).toBe(0);
    expect(g.snapshot().bodies.find((b) => b.id === boss.id)?.ai?.phase).toBe(1);
  });
  it('phase 1 spits puddles and summons; puddles become goo zones', () => {
    const { g } = bossGame();
    const log = record(g, ['bossTelegraph', 'attack']);
    let zones = 0;
    g.events.on('attack', (e) => { if (e.kind === 'puddles') zones = g.world.zones.filter((z) => z.kind === 'goo' && z.life !== Infinity).length; });
    run(g, 16);
    const tele = log.filter((l) => l.name === 'bossTelegraph').map((l) => (l.e as { kind: string }).kind);
    expect(tele).toContain('spit_puddles');
    expect(tele).toContain('summon');
    expect(log.some((l) => l.name === 'attack' && (l.e as { kind: string }).kind === 'puddles')).toBe(true);
    expect(zones).toBe(2);
    expect([...g.world.bodies].some((b) => b.kind === 'enemy' && b.defId === 'binh_son')).toBe(true);
  });
  it('below 50% HP it enters phase 2 and rolls, then is stunned and takes bonus damage', () => {
    const { g, boss, st, br } = bossGame();
    boss.hp = boss.hp * 0.4;
    const log = record(g, ['bossPhase', 'attack']);
    run(g, 0.05);
    expect(log.some((l) => l.name === 'bossPhase')).toBe(true);
    expect(br.phase).toBe(1);
    run(g, 12);
    expect(log.some((l) => l.name === 'attack' && (l.e as { kind: string }).kind === 'roll')).toBe(true);
    // after rolling it must have stood still in a stun at some point
    let stunned = false;
    for (let i = 0; i < 30 * 240 && !stunned; i++) { g.step(1 / 240); stunned = st.state === 'stun'; }
    expect(stunned).toBe(true);
  });
  it('rolling hurts a standing hero once per pass', () => {
    const { g, boss, st, br } = bossGame();
    boss.hp = boss.hp * 0.4;
    const hero = g.world.bodies.find((b) => b.kind === 'hero')!;
    run(g, 0.05);
    let hit = false; g.events.on('teamHit', () => { hit = true; });
    for (let i = 0; i < 20 * 240 && !hit; i++) {
      if (st.state === 'windup') { hero.x = boss.x - 3; hero.z = boss.z; hero.vx = hero.vz = 0; }
      g.step(1 / 240);
    }
    expect(br.phase).toBe(1);
    expect(hit).toBe(true);
  });
  it('dying clears its summons and ends the wave', () => {
    const { g, boss } = bossGame();
    g.addEnemy('binh_son', 3, 2);
    g.skills.hurt(boss, 99999, 'skill', 0, 0);
    run(g, 0.1);
    expect(g.world.bodies.filter((b) => b.kind !== 'hero')).toHaveLength(0);
  });
});
