import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyKill: an enemy that dies bursts and hurts what is around it (only while frozen when `frozenOnly` is not false). */
export const frozenBurst: RelicEffect = (c, p) => {
  c.on('onEnemyKill', (e) => {
    const s = c.g.skills;
    if (p.frozenOnly !== false && !s.isFrozen(e.enemyId)) return;
    const chain = e.shotId ? c.g.shots.get(e.shotId)?.chain ?? 0 : 0;
    for (const b of s.enemiesNear(e.x, e.z, num(p, 'radius', 1.6))) {
      if (b.id !== e.enemyId) s.hurt(b, num(p, 'dmg', 20), 'blast', e.shotId, chain);
    }
  });
};
