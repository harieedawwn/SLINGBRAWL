import { describe, expect, it } from 'vitest';
import { data, newGame, place, record, run } from '../helpers';

const lanesDmg = (data.bosses.find((b) => b.id === 'chao_gang')!.phases[0]!.attacks[0]!.dmg as number);

function alley(seed = 5) {
  const g = newGame(seed, { combat: true, biome: 'hem_chao_nong' });
  const boss = g.addEnemy('chao_gang', 4.5, 0);
  return { g, boss, br: g.combat!.brains.get(boss.id)! };
}

describe('Hẻm Chảo Nóng', () => {
  it('has three oil zones that cut friction', () => {
    const g = newGame(2, { combat: true, biome: 'hem_chao_nong' });
    const oil = g.world.zones.filter((z) => z.kind === 'oil');
    expect(oil).toHaveLength(3);
    expect(oil.every((z) => z.frictionMul < 1 && z.life === Infinity)).toBe(true);
  });
  it('Chai Tương Ớt leaves a hot-sauce puddle that hurts heroes standing in it', () => {
    const g = newGame(2, { combat: true, biome: 'hem_chao_nong' });
    const e = g.addEnemy('chai_tuong_ot', 2, 2);
    const log = record(g, ['kill', 'teamHit']);
    g.combat!.hurt(e, g.combat!.ai.get(e.id)!, 999, 0, 0, 'hit', false, e.x, e.z);
    run(g, 0.05);
    const z = g.world.zones.find((q) => q.kind === 'hot_sauce');
    expect(log.some((l) => l.name === 'kill')).toBe(true);
    expect(z?.dps).toBe(6);
    const h = g.world.bodies.find((b) => b.kind === 'hero')!;
    place(h, z!.x, z!.z);
    const hp = g.team.hp;
    run(g, 1.5);
    expect(g.team.hp).toBeLessThan(hp);
  });
  it('phase 1: fire lanes telegraph then burn; summons Chai Tương Ớt', () => {
    const { g } = alley();
    const log = record(g, ['bossTelegraph', 'bossFire']);
    run(g, 14);
    const tele = log.filter((l) => l.name === 'bossTelegraph').map((l) => (l.e as { kind: string }).kind);
    expect(tele).toContain('fire_lanes');
    expect(tele).toContain('summon');
    const fire = log.find((l) => l.name === 'bossFire')!.e as { lanes: { axis: string; w: number }[] };
    expect(fire.lanes).toHaveLength(2);
    expect(fire.lanes[0]!.w).toBe(0.9);
    expect([...g.world.bodies].some((b) => b.defId === 'chai_tuong_ot')).toBe(true);
  });
  it('a hero standing on a fire lane takes its damage once', () => {
    const { g } = alley();
    const hits: number[] = [];
    g.events.on('bossFire', (e) => {
      const h = g.world.bodies.find((b) => b.kind === 'hero')!;
      const l = e.lanes[0]!;
      if (l.axis === 'z') place(h, 0, l.c); else place(h, l.c, 0);
    });
    g.events.on('teamHit', (e) => hits.push(e.dmg));
    run(g, 8);
    expect(hits.length).toBeGreaterThanOrEqual(1);
    expect(hits[0]).toBe(lanesDmg);
  });
  it('phase 2: spin pulls heroes in, blasts them out, then the boss is stunned and vulnerable', () => {
    const { g, boss, br } = alley();
    boss.hp = boss.hp * 0.4;
    const h = g.world.bodies.find((b) => b.kind === 'hero')!;
    const log = record(g, ['attack', 'bossPhase']);
    let minD = Infinity; let stunned = false;
    for (let i = 0; i < 240 * 14; i++) {
      g.step(1 / 240);
      if (g.combat!.ai.get(boss.id)?.state === 'windup' && br.cur?.kind === 'spin_pull_blast') place(h, boss.x - 3.5, boss.z);
      if (br.cur?.kind === 'spin_pull_blast' && g.combat!.ai.get(boss.id)?.state === 'attack') minD = Math.min(minD, Math.hypot(h.x - boss.x, h.z - boss.z));
      if (g.combat!.ai.get(boss.id)?.state === 'stun') stunned = true;
    }
    expect(br.phase).toBe(1);
    expect(log.some((l) => l.name === 'attack' && (l.e as { kind: string }).kind === 'blast')).toBe(true);
    expect(minD).toBeLessThan(3.4);
    expect(stunned).toBe(true);
  });
});
