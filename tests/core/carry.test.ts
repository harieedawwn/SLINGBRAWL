import { describe, expect, it } from 'vitest';
import { newGame, place, record, run } from '../helpers';

describe('carry-through', () => {
  it('hero keeps >= 55% of its speed after hitting an enemy', () => {
    const g = newGame(1, { squad: ['capy'] });
    const hero = g.heroBody('capy')!;
    const e = g.addEnemy('binh_son', 0, 1.4);
    place(hero, -hero.r - e.r - 0.1, 1.4);
    e.x = 0;
    g.launch('capy', 1, 0, 0.7);
    const pre = Math.hypot(hero.vx, hero.vz);
    const log = record(g, ['enemyHit']);
    for (let i = 0; i < 240 && log.length === 0; i++) g.step(1 / 240);
    expect(log).toHaveLength(1);
    const post = Math.hypot(hero.vx, hero.vz);
    expect(post).toBeGreaterThanOrEqual(0.55 * pre * 0.99); // a little drag may pass before the hit
    expect(hero.vx).toBeGreaterThan(0); // still travelling forward
    expect(e.vx).toBeGreaterThan(post * 0.8);
    expect(e.knock).toBeGreaterThan(0);
  });

  it('one shot hits two enemies in a row', () => {
    const g = newGame(1, { squad: ['capy'] });
    const hero = g.heroBody('capy')!;
    place(hero, -4, 1.4);
    g.addEnemy('binh_son', -2.2, 1.4 + 0.55); // glancing hit: it flies off sideways
    g.addEnemy('binh_son', -1.3, 0.55); // on the line the hero takes after the glancing hit
    const log = record(g, ['enemyHit']);
    g.launch('capy', 1, 0, 0.8);
    run(g, 1.2);
    const ids = new Set(log.map((l) => (l.e as { enemyId: number }).enemyId));
    expect(ids.size).toBe(2);
  });

  it('a heavy enemy sends the hero back instead of letting it through', () => {
    const g = newGame(1, { squad: ['hong_dao'] });
    const hero = g.heroBody('hong_dao')!; // mass 0.9 vs golem 1.6
    place(hero, -3, 1.4);
    g.addEnemy('golem_nap_thung', 0, 1.4);
    g.launch('hong_dao', 1, 0, 0.7);
    const log = record(g, ['enemyHit']);
    for (let i = 0; i < 240 && log.length === 0; i++) g.step(1 / 240);
    expect(hero.vx).toBeLessThan(0);
  });
});
