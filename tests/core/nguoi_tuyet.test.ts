import { describe, expect, it } from 'vitest';
import { data, newGame, place, record, run } from '../helpers';

function plaza(seed = 5) {
  const g = newGame(seed, { combat: true, biome: 'quang_truong_bang' });
  const boss = g.addEnemy('nguoi_tuyet_be_tong', 4.5, 0);
  return { g, boss, br: g.combat!.brains.get(boss.id)! };
}

describe('Quảng Trường Băng', () => {
  it('has a slippery floor', () => {
    const g = newGame(1, { combat: true, biome: 'quang_truong_bang' });
    expect(g.world.friction).toBeLessThan(0.7);
  });
  it('a frozen enemy that is knocked slides into another one and deals the extra slide damage', () => {
    const g = newGame(3, { combat: true, biome: 'quang_truong_bang' });
    const a = g.addEnemy('binh_son', -2, -2); const b = g.addEnemy('binh_son', 1, -2);
    g.skills.freeze(a, 5);
    a.knock = 1; a.vx = 9; a.vz = 0;
    const log = record(g, ['domino', 'damage']);
    run(g, 0.6);
    expect(log.some((l) => l.name === 'domino')).toBe(true);
    const slide = log.filter((l) => l.name === 'damage' && (l.e as { enemyId: number; dmg: number }).enemyId === b.id).map((l) => (l.e as { dmg: number }).dmg);
    expect(slide.some((d) => d === 20)).toBe(true);
  });
  it('phase 1: throws ice blocks that hurt a hero standing still', () => {
    const { g } = plaza();
    const log = record(g, ['bossTelegraph', 'teamHit']);
    const h = g.world.bodies.find((q) => q.kind === 'hero')!;
    for (let i = 0; i < 240 * 8; i++) { g.step(1 / 240); place(h, -3, 3); }
    expect(log.some((l) => l.name === 'bossTelegraph' && (l.e as { kind: string }).kind === 'throw_ice_blocks')).toBe(true);
    expect(log.some((l) => l.name === "teamHit" && (l.e as { dmg: number }).dmg === (data.bosses.find((b) => b.id === "nguoi_tuyet_be_tong")!.phases[0]!.attacks[0]!.dmg as number))).toBe(true);
  });
  it('a block batted back by a fast hero hurts the boss for reflectDmgToBoss', () => {
    const { g, boss } = plaza();
    const h = g.world.bodies.find((q) => q.kind === 'hero')!;
    const before = boss.hp;
    let sent = false;
    for (let i = 0; i < 240 * 10 && boss.hp === before; i++) {
      g.step(1 / 240);
      const p = g.combat!.projectiles.find((q) => q.ice && !q.deflected);
      if (p && !sent) { place(h, p.x - 0.3, p.z, 12, 0); sent = true; }
    }
    expect(boss.hp).toBeLessThan(before);
    expect((before - boss.hp) % 60).toBe(0);
  });
  it('ice armor soaks hits, a chain >= 2 breaks it', () => {
    const { g, boss, br } = plaza();
    boss.hp = boss.hp * 0.4;
    const log = record(g, ['bossArmor']);
    for (let i = 0; i < 240 * 12 && !log.length; i++) g.step(1 / 240);
    expect(log[0]!.e).toMatchObject({ on: true });
    const hp = boss.hp;
    g.combat!.hurt(boss, g.combat!.ai.get(boss.id)!, 100, 1, 0, 'hit', false, boss.x, boss.z);
    expect(hp - boss.hp).toBeCloseTo(15, 5);
    g.combat!.hurt(boss, g.combat!.ai.get(boss.id)!, 100, 1, 2, 'hit', false, boss.x, boss.z);
    expect(log.some((l) => (l.e as { on: boolean }).on === false)).toBe(true);
    expect(br.mem).toBeTruthy();
    const hp2 = boss.hp;
    g.combat!.hurt(boss, g.combat!.ai.get(boss.id)!, 100, 1, 0, 'hit', false, boss.x, boss.z);
    expect(hp2 - boss.hp).toBe(100);
  });
});
