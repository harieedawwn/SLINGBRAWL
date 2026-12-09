import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: freezes enemies within `radius` for `duration` s. Frozen enemies stop acting and slide when hit. */
export const freezeNova: SkillEffect = (s, hero, p, at) => {
  const r = num(p, 'radius', 2); const dur = num(p, 'duration', 3);
  s.announce('freeze_nova', 'bump', hero, at.x, at.z, r);
  for (const e of s.enemiesNear(at.x, at.z, r)) s.freeze(e, dur);
};
