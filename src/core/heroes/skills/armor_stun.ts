import { setState } from '../../enemies/ai';
import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: `shield` points of squad shield now; the first enemy hit is stunned for `stun` s. */
export const armorStun: SkillEffect = (s, hero, p) => {
  s.addShield(num(p, 'shield', 25));
  s.announce('armor_stun', 'launch', hero, hero.x, hero.z, 0.9);
  const arm = s.arm(hero, {
    onEnemyHit: (e) => {
      if (e.heroBodyId !== hero.id) return;
      arm.dead = true;
      const st = s.combat?.ai.get(e.enemyId);
      if (st && !st.done) { st.locked = false; setState(st, 'stun', num(p, 'stun', 0.8)); }
      s.announce('armor_stun_hit', 'launch', hero, e.x, e.z, 1);
    },
  });
};
