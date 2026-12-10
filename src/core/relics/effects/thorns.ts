import type { RelicEffect } from '../types';
import { num } from '../types';

/** teamHit: `pct`% of the damage the team took is thrown back at enemies near the struck hero. */
export const thorns: RelicEffect = (c, p) => {
  c.sub('teamHit', (e) => {
    const s = c.g.skills;
    const dmg = (e.dmg * num(p, 'pct', 40)) / 100;
    for (const b of s.enemiesNear(e.x, e.z, num(p, 'radius', 3))) s.hurt(b, dmg, 'skill', 0, 1);
  });
};
