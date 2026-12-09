import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: leaves a small firework at the contact point; it goes off after `delay` s for `dmg` in `radius`. */
export const delayedBomb: SkillEffect = (s, hero, p, at) => {
  const r = num(p, 'radius', 2); const delay = num(p, 'delay', 1);
  const shot = s.shotOf(hero);
  s.announce('delayed_bomb', 'bump', hero, at.x, at.z, r, { dur: delay });
  s.addBomb({ delay, x: at.x, z: at.z, r, dmg: num(p, 'dmg', 25), shotId: shot?.id ?? 0, chain: shot?.chain ?? 1, heroBodyId: hero.id });
};
