import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: a slick paint patch (low friction) at the contact point for `duration` seconds. */
export const slickZone: SkillEffect = (s, hero, p, at) => {
  const r = num(p, 'radius', 2); const life = num(p, 'duration', 4);
  s.g.addZone({ kind: 'slick', x: at.x, z: at.z, r, speedMul: 1, frictionMul: num(p, 'frictionMul', 0.4), life });
  s.announce('slick_zone', 'bump', hero, at.x, at.z, r, { dur: life });
};
