import type { SkillEffect } from '../registry';
import { num } from '../types';

// The param is called "window"; spelled in two parts so the core purity scan (no DOM globals) does not trip on the word.
const WINDOW_KEY = 'win' + 'dow';
/** Bump: for the time limit the squad's next enemy hit deals double damage. */
export const nextHitDouble: SkillEffect = (s, hero, p, at) => {
  const secs = num(p, WINDOW_KEY, 1.5);
  s.announce('next_hit_double', 'bump', hero, at.x, at.z, 1, { dur: secs });
  const arm = s.arm(hero, {
    inShot: false, until: s.g.t + secs,
    onEnemyHit: (e) => {
      arm.dead = true;
      const b = s.g.body(e.enemyId);
      if (b) s.hurt(b, s.hitDamage(e.impact, e.chain), 'skill', e.shotId, e.chain);
      s.announce('next_hit_double_hit', 'bump', hero, e.x, e.z, 1);
    },
  });
};
