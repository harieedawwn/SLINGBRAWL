import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: the first thing the hero hits blows up for `dmg` in `radius`. */
export const blastFirst: SkillEffect = (s, hero, p) => {
  const r = num(p, 'radius', 1.8); const dmg = num(p, 'dmg', 15);
  s.announce('blast_first', 'launch', hero, hero.x, hero.z, 0.8);
  const arm = s.arm(hero, {
    onEnemyHit: (e) => {
      if (e.heroBodyId !== hero.id) return;
      arm.dead = true;
      s.announce('blast_first_hit', 'launch', hero, e.x, e.z, r);
      for (const o of s.enemiesNear(e.x, e.z, r)) { s.hurt(o, dmg, 'blast', e.shotId, e.chain); if (o.id !== e.enemyId) s.push(o, o.x - e.x, o.z - e.z, 4); }
    },
  });
};
