import type { RelicEffect } from '../types';
import { num } from '../types';

/** Bão Tuyết — onEnemyHit freezes the target; a frozen enemy that dies shatters: blast around it and the neighbours are flung away across the ice. */
export const blizzard: RelicEffect = (c, p) => {
  c.on('onEnemyHit', (e) => {
    const b = c.g.body(e.enemyId); if (!b) return;
    c.g.skills.freeze(b, num(p, 'freeze', 1.2));
  });
  c.sub('kill', (e) => {
    const s = c.g.skills;
    if (!s.isFrozen(e.enemyId)) return;
    const chain = e.shotId ? c.g.shots.get(e.shotId)?.chain ?? 1 : 1;
    c.g.events.emit('skill', { effect: 'delayed_bomb_boom', slot: 'bump', heroId: '', bodyId: 0, shotId: e.shotId, x: e.x, z: e.z, r: num(p, 'radius', 2.4) });
    for (const b of s.enemiesNear(e.x, e.z, num(p, 'radius', 2.4))) {
      if (b.id === e.enemyId) continue;
      s.hurt(b, num(p, 'dmg', 55), 'blast', e.shotId, chain);
      s.push(b, b.x - e.x, b.z - e.z, num(p, 'slide', 7));
    }
  });
};
