import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyKill: every `kills` kills heal `pct`% of team max HP. */
export const killHeal: RelicEffect = (c, p) => {
  let n = 0;
  c.on('onEnemyKill', () => {
    if (++n % num(p, 'kills', 3) !== 0) return;
    c.g.skills.heal((c.g.team.max * num(p, 'pct', 4)) / 100);
  });
};
