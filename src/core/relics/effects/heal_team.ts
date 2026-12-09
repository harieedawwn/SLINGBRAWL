import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWaveEnd: heal the team bar by pct of its max. */
export const healTeam: RelicEffect = (c, p) => {
  c.on('onWaveEnd', () => {
    const t = c.g.team;
    t.hp = Math.min(t.max, t.hp + Math.round((t.max * num(p, 'pct')) / 100));
  });
};
