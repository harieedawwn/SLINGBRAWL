import type { RelicEffect } from '../types';
import { num } from '../types';

/** Vũ Điệu Phân Thân — onTireBounce: a hero bouncing off a tyre sends out a short-lived copy; at most `max` copies at once. */
export const cloneDance: RelicEffect = (c, p) => {
  const ghosts: { id: number; t: number; shot: number }[] = [];
  c.on('onTireBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId || ghosts.length >= num(p, 'max', 3)) return;
    const src = c.g.body(e.bodyId); if (!src) return;
    ghosts.push({ id: c.g.spawnGhost(src, e.shotId), t: num(p, 'duration', 2), shot: e.shotId });
  });
  c.sub('shotEnd', (e) => {
    for (let i = ghosts.length - 1; i >= 0; i--) if ((ghosts[i] as { shot: number }).shot === e.shotId) { c.g.removeBody((ghosts[i] as { id: number }).id); ghosts.splice(i, 1); }
  });
  c.sub('tick', ({ dt }) => {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const gh = ghosts[i] as { id: number; t: number };
      gh.t -= dt;
      if (gh.t <= 0 || !c.g.body(gh.id)) { c.g.removeBody(gh.id); ghosts.splice(i, 1); }
    }
  });
};
