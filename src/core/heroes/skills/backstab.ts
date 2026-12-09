import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: a hit from behind (hero moves the way the enemy faces) does `mul`x damage, as a crit. */
export const backstab: SkillEffect = (s, hero, p) => {
  const mul = num(p, 'mul', 2);
  s.announce('backstab', 'launch', hero, hero.x, hero.z, 0.8);
  s.arm(hero, {
    onEnemyHit: (e) => {
      if (e.heroBodyId !== hero.id) return;
      const b = s.g.body(e.enemyId); const st = s.combat?.ai.get(e.enemyId);
      if (!b || !st) return;
      const sp = Math.hypot(e.hvx, e.hvz) || 1;
      if ((e.hvx / sp) * st.fx + (e.hvz / sp) * st.fz < 0.35) return;
      s.hurt(b, Math.round(s.hitDamage(e.impact, e.chain) * (mul - 1)), 'skill', e.shotId, e.chain, true);
      s.announce('backstab_hit', 'launch', hero, e.x, e.z, 1);
    },
  });
};
