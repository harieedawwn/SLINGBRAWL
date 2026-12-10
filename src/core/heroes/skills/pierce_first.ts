import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: the first enemy hit does not slow the hero and is shoved `knockbackPct`% harder; with `ignoreShield` frontal shields do not block this shot. */
export const pierceFirst: SkillEffect = (s, hero, p) => {
  const k = 1 + num(p, 'knockbackPct', 60) / 100;
  s.announce('pierce_first', 'launch', hero, hero.x, hero.z, 0.8);
  const shot = s.shotOf(hero);
  if (p.ignoreShield && shot) s.g.shieldBreak.add(shot.id);
  const arm = s.arm(hero, {
    onEnemyHit: (e) => {
      if (e.heroBodyId !== hero.id) return;
      arm.dead = true;
      const enemy = s.g.body(e.enemyId);
      hero.vx = e.hvx; hero.vz = e.hvz;
      if (enemy) { enemy.vx *= k; enemy.vz *= k; }
      s.announce('pierce_first_hit', 'launch', hero, e.x, e.z, 1.2);
    },
  });
};
