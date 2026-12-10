import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyHit: a bolt jumps from the struck enemy to the nearest other one. */
export const hitZap: RelicEffect = (c, p) => {
  c.on('onEnemyHit', (e) => {
    const g = c.g;
    const near = g.world.bodies
      .filter((b) => b.kind !== 'hero' && b.hp > 0 && b.id !== e.enemyId)
      .sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z) || a.id - b.id)[0];
    if (near) g.skills.hurt(near, num(p, 'dmg', 28), 'skill', e.shotId, e.chain);
  });
};
