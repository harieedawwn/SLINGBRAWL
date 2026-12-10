import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: heal the squad `heal` HP. (Heroes carry no ailments in this build, so the cleanse part has nothing to clear.) */
export const healCleanse: SkillEffect = (s, hero, p, at) => {
  s.heal(num(p, 'heal', 18));
  s.announce('heal_cleanse', 'bump', hero, at.x, at.z, 1.5);
};
