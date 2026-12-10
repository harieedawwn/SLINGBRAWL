import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyHit: slows the enemy; from `freezeAt` stacks of this relic it freezes it instead. */
export const frostTouch: RelicEffect = (c, p) => {
  c.on('onEnemyHit', (e) => {
    const b = c.g.body(e.enemyId); if (!b) return;
    const s = c.g.skills;
    if (c.stacks >= num(p, 'freezeAt', 3)) s.freeze(b, num(p, 'freeze', 1.5));
    else s.slow(b, num(p, 'pct', 35), num(p, 'seconds', 2.5));
  });
};
