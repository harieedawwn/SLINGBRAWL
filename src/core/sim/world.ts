import type { BiomeDef, BossDef, EnemyDef, GameData, HeroDef } from '../../data/schema';
import type { Rng } from './rng';
import type { Body, World, Zone } from './types';

export function makeHeroBody(id: number, def: HeroDef, data: GameData, x: number, z: number): Body {
  const p = data.balance.physics;
  return {
    id, kind: 'hero', defId: def.id, x, z, vx: 0, vz: 0,
    r: p.heroRadius, mass: def.stats.mass * p.heroMass,
    bounce: def.stats.bounce, speed: def.stats.speed,
    knock: 0, driven: false, shotId: 0, hp: def.stats.hp,
  };
}

export function makeEnemyBody(id: number, def: EnemyDef | BossDef, kind: 'enemy' | 'boss', x: number, z: number): Body {
  return {
    id, kind, defId: def.id, x, z, vx: 0, vz: 0,
    r: def.radius, mass: def.mass, bounce: 1, speed: 1,
    knock: 0, driven: false, shotId: 0, hp: def.hp,
  };
}

/** Starting spot for the n-th of `count` heroes: a column on the left side of the court. */
export function heroStart(n: number, count: number): { x: number; z: number } {
  const gap = 1.9;
  return { x: -3.4, z: (n - (count - 1) / 2) * gap };
}

/** Build the static part of a world (arena, bumpers, floor zones) from a biome. Random zones use `rng`. */
export function createWorld(biome: BiomeDef, rng: Rng, nextId: () => number): World {
  const world: World = {
    w: biome.arena.w, d: biome.arena.d, friction: biome.friction,
    bodies: [],
    bumpers: biome.bumpers.map((b) => ({ ...b })),
    zones: [],
  };
  for (const z of biome.zones) {
    const count = z.random ?? 1;
    for (let i = 0; i < count; i++) {
      let x = z.x ?? 0;
      let zz = z.z ?? 0;
      if (z.random) {
        // Rejection-sample a spot inside the court that does not sit on a bumper.
        for (let tries = 0; tries < 30; tries++) {
          x = rng.range(-world.w / 2 + z.r, world.w / 2 - z.r);
          zz = rng.range(-world.d / 2 + z.r, world.d / 2 - z.r);
          const clear = world.bumpers.every((b) => Math.hypot(b.x - x, b.z - zz) > b.r + z.r * 0.5);
          if (clear) break;
        }
      }
      const zone: Zone = {
        id: nextId(), kind: z.kind, x, z: zz, r: z.r,
        speedMul: z.speedMul ?? 1, frictionMul: z.frictionMul ?? 1, life: Infinity,
      };
      world.zones.push(zone);
    }
  }
  return world;
}
