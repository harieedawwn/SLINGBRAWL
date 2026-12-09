import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: while flying, enemies within `radius` are drawn toward the hero (drift speed `force` x 0.2 u/s). */
export const pullEnemies: SkillEffect = (s, hero, p) => {
  const radius = num(p, 'radius', 2.4); const force = num(p, 'force', 9);
  s.announce('pull_enemies', 'launch', hero, hero.x, hero.z, radius);
  s.arm(hero, {
    tick: (dt) => {
      for (const e of s.enemiesNear(hero.x, hero.z, radius)) {
        const d = Math.hypot(hero.x - e.x, hero.z - e.z);
        if (d <= hero.r + e.r + 0.05) continue; // already touching: do not jam
        // Driven enemies reset their velocity every tick, so the pull moves them directly (force x 0.2 u/s).
        const k = (force * 0.2 * dt) / d;
        e.x += (hero.x - e.x) * k; e.z += (hero.z - e.z) * k;
      }
    },
  });
};
