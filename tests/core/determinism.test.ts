import { describe, expect, it } from 'vitest';
import { newGame } from '../helpers';
import type { Game } from '../../src/core/sim';

function script(g: Game): void {
  g.addEnemy('binh_son', 1, 1);
  g.addEnemy('golem_nap_thung', 3, -2);
  g.addEnemy('phao_chay', -1, 3);
  const cmds: [number, () => void][] = [
    [0, () => g.launch('capy', 1, 0.2, 0.9)],
    [90, () => { g.setAiming(true); }],
    [150, () => { g.launch('banh_quy', 0.8, -0.6, 0.7); g.setAiming(false); }],
    [320, () => g.select('hong_dao')],
    [360, () => g.launch('hong_dao', 1, 1, 1)],
  ];
  for (let f = 0; f < 900; f++) {
    for (const [at, fn] of cmds) if (at === f) fn();
    g.step(1 / 60);
  }
}

describe('determinism', () => {
  it('same seed + same commands => identical snapshot hash', () => {
    const a = newGame(777, { biome: 'hem_chao_nong' });
    const b = newGame(777, { biome: 'hem_chao_nong' });
    script(a); script(b);
    expect(a.hash()).toBe(b.hash());
    expect(JSON.stringify(a.snapshot())).toBe(JSON.stringify(b.snapshot()));
  });

  it('the seed shows up in seeded content (random oil zones)', () => {
    const a = newGame(1, { biome: 'hem_chao_nong' });
    const b = newGame(2, { biome: 'hem_chao_nong' });
    const c = newGame(1, { biome: 'hem_chao_nong' });
    expect(a.world.zones).toHaveLength(3);
    expect(JSON.stringify(a.world.zones)).not.toBe(JSON.stringify(b.world.zones));
    expect(JSON.stringify(a.world.zones)).toBe(JSON.stringify(c.world.zones));
  });

  it('a different command changes the hash', () => {
    const a = newGame(5); const b = newGame(5);
    a.launch('capy', 1, 0, 0.5); b.launch('capy', 1, 0, 0.6);
    for (let i = 0; i < 60; i++) { a.step(1 / 60); b.step(1 / 60); }
    expect(a.hash()).not.toBe(b.hash());
  });
});
