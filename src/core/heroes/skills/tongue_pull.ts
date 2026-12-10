import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: the tongue yanks the nearest enemy within `range` toward this hero. */
export const tonguePull: SkillEffect = (s, hero, p, at) => {
  const e = s.nearestEnemy(hero.x, hero.z, num(p, 'range', 6));
  s.announce('tongue_pull', 'bump', hero, hero.x, hero.z, 1, e ? { x2: e.x, z2: e.z } : {});
  if (e) s.push(e, hero.x - e.x, hero.z - e.z, num(p, 'force', 9));
  void at;
};
