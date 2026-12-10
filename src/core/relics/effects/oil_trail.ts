import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWaveStart arms it; the first shot of the wave leaves `zones` slick oil puddles along its path. */
export const oilTrail: RelicEffect = (c, p) => {
  let ready = true;
  c.on('onWaveStart', () => { ready = true; });
  c.sub('launch', (e) => {
    if (!ready) return;
    ready = false;
    const total = Math.max(1, Math.round(num(p, 'zones', 2)));
    const g = c.g; let left = total; let last = { x: e.x, z: e.z };
    const off = g.events.on('tick', () => {
      const b = g.body(e.bodyId);
      if (!b || b.shotId !== e.shotId || left <= 0) { off(); return; }
      if (Math.hypot(b.x - last.x, b.z - last.z) < 1.6) return;
      last = { x: b.x, z: b.z }; left--;
      g.addZone({ kind: 'oil_trail', x: b.x, z: b.z, r: 0.9, speedMul: 1, frictionMul: 0.3, life: 6 });
      g.events.emit('skill', { effect: 'oil_trail', slot: 'launch', heroId: b.defId, bodyId: b.id, shotId: e.shotId, x: b.x, z: b.z, r: 0.9, dur: 6 });
    });
  });
};
