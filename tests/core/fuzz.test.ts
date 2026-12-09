import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/sim';
import { createGame } from '../../src/core/sim';
import { data } from '../helpers';

const SHOTS = 10_000;

describe('fuzz', () => {
  it(`${SHOTS} random shots: no NaN, nothing leaves the arena, every shot ends in time`, () => {
    const rnd = new Rng(12345);
    const ids = data.heroes.map((h) => h.id);
    const foes = [...data.enemies.map((e) => e.id), ...data.bosses.map((b) => b.id)];
    const maxEnd = data.balance.shot.maxTime + 3; // 4 s + overtime tail
    let longest = 0;
    let shots = 0;
    let chains = 0;
    let gameSeed = 0;

    while (shots < SHOTS) {
      const biome = rnd.pick(data.biomes);
      const squad: string[] = [];
      while (squad.length < 3) { const id = rnd.pick(ids); if (!squad.includes(id)) squad.push(id); }
      const g = createGame(data, ++gameSeed, { biome: biome.id, squad });
      const hw = g.world.w / 2;
      const hd = g.world.d / 2;
      for (let i = rnd.int(9); i > 0; i--) {
        const e = g.addEnemy(rnd.pick(foes), rnd.range(-hw + 1.5, hw - 1.5), rnd.range(-hd + 1.5, hd - 1.5));
        e.vx = rnd.range(-3, 3); e.vz = rnd.range(-3, 3); // some already sliding
      }
      g.events.on('shotEnd', (e) => { longest = Math.max(longest, e.duration); chains = Math.max(chains, e.chain); });
      g.events.on('overtime', () => {});

      let guard = 0;
      while (shots < SHOTS && guard++ < 6) {
        // launch 1-2 heroes, random angle and power (edges included)
        const n = 1 + rnd.int(2);
        for (let k = 0; k < n; k++) {
          const hero = g.heroBody(rnd.pick(squad));
          if (!hero) continue;
          const a = rnd.range(0, Math.PI * 2);
          const pw = rnd.next() < 0.1 ? (rnd.next() < 0.5 ? 0 : 1) : rnd.next();
          if (g.launch(hero.defId, Math.cos(a), Math.sin(a), pw)) shots++;
        }
        let t = 0;
        while (g.shotActive && t < 20) {
          g.step(1 / 60);
          t += 1 / 60;
          for (const b of g.world.bodies) {
            if (!Number.isFinite(b.x + b.z + b.vx + b.vz)) throw new Error(`NaN: ${b.defId} seed ${gameSeed}`);
            if (Math.abs(b.x) > hw - b.r + 1e-6 || Math.abs(b.z) > hd - b.r + 1e-6) {
              throw new Error(`left the arena: ${b.defId} at ${b.x},${b.z} seed ${gameSeed}`);
            }
          }
        }
        expect(g.shotActive, `shot never ended (seed ${gameSeed})`).toBe(false);
        // let charges recover a bit between volleys
        for (let i = 0; i < 30; i++) g.step(1 / 60);
      }
    }
    expect(longest).toBeLessThanOrEqual(maxEnd);
    expect(chains).toBeGreaterThanOrEqual(3); // the fuzz really builds chains
    console.log(`fuzz: ${shots} shots, longest ${longest.toFixed(2)} s, best chain ${chains}`);
  });
});
