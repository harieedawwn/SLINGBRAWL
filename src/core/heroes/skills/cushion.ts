import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: the striking ally rebounds `pct`% harder and the squad gains `shield` shield. */
export const cushion: SkillEffect = (s, hero, p, at) => {
  const k = 1 + num(p, 'pct', 30) / 100;
  s.announce('cushion', 'bump', hero, at.x, at.z, 1.3);
  const o = at.other;
  if (o) { o.vx *= k; o.vz *= k; }
  s.addShield(num(p, 'shield', 15));
};
