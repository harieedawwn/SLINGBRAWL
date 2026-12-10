import type { RelicEffect } from '../types';
import { num } from '../types';

/** Hố Đen Tử Thần — onAllyBump: a hole drags enemies to its centre for `duration` s, then goes off as a crit blast (×`critMul`). One hole at a time. */
export const blackHoleDoom: RelicEffect = (c, p) => {
  let hole: { x: number; z: number; t: number; shot: number; chain: number } | null = null;
  const radius = num(p, 'radius', 2.8);
  c.sub('waveStart', () => { hole = null; });
  c.on('onAllyBump', (e) => {
    if (hole) return;
    hole = { x: e.x, z: e.z, t: num(p, 'duration', 1.2), shot: e.shotId, chain: e.chain };
    c.g.events.emit('skill', { effect: 'gravity_well', slot: 'bump', heroId: '', bodyId: e.strikerId, shotId: e.shotId, x: e.x, z: e.z, r: radius, dur: hole.t });
  });
  c.sub('tick', ({ dt }) => {
    if (!hole) return;
    const s = c.g.skills;
    hole.t -= dt;
    if (hole.t > 0) {
      for (const b of s.enemiesNear(hole.x, hole.z, radius)) {
        const d = Math.hypot(hole.x - b.x, hole.z - b.z);
        if (d < 0.15) continue;
        const k = (4 * dt) / d;
        b.x += (hole.x - b.x) * k; b.z += (hole.z - b.z) * k;
      }
      return;
    }
    const h = hole; hole = null;
    c.g.events.emit('skill', { effect: 'delayed_bomb_boom', slot: 'bump', heroId: '', bodyId: 0, shotId: h.shot, x: h.x, z: h.z, r: radius });
    for (const b of s.enemiesNear(h.x, h.z, radius)) s.hurt(b, num(p, 'dmg', 50) * num(p, 'critMul', 2.2), 'blast', h.shot, h.chain, true);
  });
};
