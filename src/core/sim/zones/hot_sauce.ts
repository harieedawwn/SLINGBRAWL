import type { Combat } from '../../combat/combat';
import { numOf, trait, type EnemyAI } from '../../enemies/ai';
import type { Body, Zone } from '../types';

const TICK = 0.6;
const timers = new WeakMap<Zone, Map<number, number>>();

/** A Chai Tương Ớt that goes down leaves a spicy puddle (trait `deathPuddle`). */
export function spawnDeathPuddle(c: Combat, b: Body, st: EnemyAI): void {
  const dp = trait(st.def, 'deathPuddle') as { radius?: number; duration?: number; dps?: number } | undefined;
  if (!dp) return;
  c.g.addZone({ kind: 'hot_sauce', x: b.x, z: b.z, r: numOf(dp.radius, 1.1), speedMul: 1, frictionMul: 1, life: numOf(dp.duration, 4), dps: numOf(dp.dps, 6) });
}

/** Heroes standing in a zone with `dps` take a small hit every 0.6 s (the team i-frames still apply). */
export function tickHotZones(c: Combat, dt: number): void {
  const w = c.g.world;
  for (const z of w.zones) {
    if (!z.dps) continue;
    let m = timers.get(z); if (!m) { m = new Map(); timers.set(z, m); }
    for (const h of w.bodies) {
      if (h.kind !== 'hero') continue;
      if (Math.hypot(h.x - z.x, h.z - z.z) > z.r + h.r * 0.3) { m.delete(h.id); continue; }
      const t = (m.get(h.id) ?? 0) + dt;
      if (t >= TICK) { m.set(h.id, t - TICK); c.damageTeam(z.dps * TICK, h, h.x, h.z); } else m.set(h.id, t);
    }
  }
}
