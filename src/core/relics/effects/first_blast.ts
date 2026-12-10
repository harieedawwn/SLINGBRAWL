import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyHit: the first hit of every shot blows up around the contact point. */
export const firstBlast: RelicEffect = (c, p) => {
  const done = new Set<number>();
  c.on('onEnemyHit', (e) => {
    if (!e.shotId || done.has(e.shotId)) return;
    done.add(e.shotId);
    const s = c.g.skills;
    for (const b of s.enemiesNear(e.x, e.z, num(p, 'radius', 2.2))) if (b.id !== e.enemyId) s.hurt(b, num(p, 'dmg', 30), 'blast', e.shotId, e.chain);
    c.g.events.emit('skill', { effect: 'shockwave', slot: 'bump', heroId: e.heroId, bodyId: e.heroBodyId, shotId: e.shotId, x: e.x, z: e.z, r: num(p, 'radius', 2.2) });
  });
  c.sub('shotEnd', (e) => { done.delete(e.shotId); });
};
