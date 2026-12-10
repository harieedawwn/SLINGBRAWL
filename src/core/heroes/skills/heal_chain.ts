import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: when this shot's chain reaches `chain`, heal `pct`% of squad max HP (once per shot). */
export const healChain: SkillEffect = (s, hero, p) => {
  const need = num(p, 'chain', 3);
  s.announce('heal_chain', 'launch', hero, hero.x, hero.z, 0.8);
  const arm = s.arm(hero, {
    onChain: (e) => {
      if (e.shotId !== hero.shotId || e.chain < need) return;
      arm.dead = true;
      s.heal((s.g.team.max * num(p, 'pct', 5)) / 100);
      s.announce('heal_chain_hit', 'launch', hero, hero.x, hero.z, 1.4);
    },
  });
};
