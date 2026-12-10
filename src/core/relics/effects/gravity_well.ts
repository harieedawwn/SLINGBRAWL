import type { RelicEffect } from '../types';
import { num } from '../types';

/** onAllyBump: the first bump of each wave opens a well that drags enemies in for `duration` s. */
export const gravityWell: RelicEffect = (c, p) => {
  let ready = true;
  let well: { x: number; z: number; t: number } | null = null;
  const radius = num(p, 'radius', 2.6);
  c.sub('waveStart', () => { ready = true; well = null; });
  c.on('onAllyBump', (e) => {
    if (!ready && p.firstPerWave !== false) return;
    ready = false;
    well = { x: e.x, z: e.z, t: num(p, 'duration', 1.5) };
    const h = c.g.body(e.strikerId);
    c.g.events.emit('skill', { effect: 'gravity_well', slot: 'bump', heroId: h?.defId ?? '', bodyId: e.strikerId, shotId: e.shotId, x: e.x, z: e.z, r: radius, dur: well.t });
  });
  c.sub('tick', ({ dt }) => {
    if (!well) return;
    well.t -= dt;
    if (well.t <= 0) { well = null; return; }
    for (const e of c.g.skills.enemiesNear(well.x, well.z, radius)) {
      const d = Math.hypot(well.x - e.x, well.z - e.z);
      if (d < 0.15) continue;
      const k = (3.2 * dt) / d; // ~3.2 u/s drift
      e.x += (well.x - e.x) * k; e.z += (well.z - e.z) * k;
    }
  });
};
