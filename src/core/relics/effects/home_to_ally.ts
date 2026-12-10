import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWallBounce: after a hero's first wall bounce in a shot, its heading bends up to `deg` toward the nearest ally. */
export const homeToAlly: RelicEffect = (c, p) => {
  const done = new Set<number>();
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId || (p.firstOnly !== false && done.has(e.shotId))) return;
    done.add(e.shotId);
    const g = c.g; const h = g.body(e.bodyId); if (!h) return;
    let best: { x: number; z: number } | undefined; let bd = Infinity;
    for (const o of g.skills.heroesOf()) {
      if (o.id === h.id) continue;
      const d = Math.hypot(o.x - h.x, o.z - h.z);
      if (d < bd) { bd = d; best = o; }
    }
    const sp = Math.hypot(h.vx, h.vz);
    if (!best || sp < 0.01) return;
    const cur = Math.atan2(h.vz, h.vx);
    let diff = Math.atan2(best.z - h.z, best.x - h.x) - cur;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const lim = (num(p, 'deg', 15) * Math.PI) / 180;
    const na = cur + Math.max(-lim, Math.min(lim, diff));
    h.vx = Math.cos(na) * sp; h.vz = Math.sin(na) * sp;
  });
  c.sub('shotEnd', (e) => { done.delete(e.shotId); });
};
