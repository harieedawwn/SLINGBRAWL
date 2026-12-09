import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWallBounce: a flying hero's bounce hurts enemies near the contact point. */
export const wallBlast: RelicEffect = (c, p) => {
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId) return;
    const s = c.g.skills;
    const chain = c.g.shots.get(e.shotId)?.chain ?? 0;
    for (const b of s.enemiesNear(e.x, e.z, num(p, 'radius', 1.4))) s.hurt(b, num(p, 'dmg', 10), 'blast', e.shotId, chain);
  });
};
