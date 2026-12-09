import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: the striking ally rebounds `mul`x faster and the squad gains `shield` points of shield. */
export const springPad: SkillEffect = (s, hero, p, at) => {
  const mul = num(p, 'mul', 1.8); const sh = num(p, 'shield', 20);
  s.announce('spring_pad', 'bump', hero, at.x, at.z, 1.4);
  const o = at.other;
  if (o) {
    const sp = Math.hypot(o.vx, o.vz);
    const cap = s.bal.physics.maxSpeed;
    const k = sp > 0 ? Math.min(mul, cap / sp) : 1;
    // send it away from the pad even if the collision left it nearly still
    if (sp < 2) { const l = Math.hypot(o.x - hero.x, o.z - hero.z) || 1; o.vx = ((o.x - hero.x) / l) * 4; o.vz = ((o.z - hero.z) / l) * 4; }
    else { o.vx *= k; o.vz *= k; }
  }
  s.addShield(sh);
};
