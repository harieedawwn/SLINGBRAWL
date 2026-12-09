import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: the ally that struck this hero flies `pct`% faster. */
export const allySpeedBoost: SkillEffect = (s, hero, p, at) => {
  const k = 1 + num(p, 'pct', 40) / 100;
  s.announce('ally_speed_boost', 'bump', hero, at.x, at.z, 1.2);
  const o = at.other; if (!o) return;
  o.vx *= k; o.vz *= k;
};
