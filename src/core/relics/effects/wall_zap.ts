import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWallBounce: lightning hits the nearest `targets` enemies. */
export const wallZap: RelicEffect = (c, p) => {
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId) return;
    const g = c.g;
    const chain = g.shots.get(e.shotId)?.chain ?? 0;
    const near = g.world.bodies
      .filter((b) => b.kind !== 'hero' && b.hp > 0)
      .sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z) || a.id - b.id)
      .slice(0, num(p, 'targets', 2));
    for (const b of near) g.skills.hurt(b, num(p, 'dmg', 12), 'skill', e.shotId, chain);
  });
};
