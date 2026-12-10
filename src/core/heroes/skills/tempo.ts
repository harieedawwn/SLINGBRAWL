import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: the striker flies `pct`% faster and the shot's chain counter goes up by `chain`. */
export const tempo: SkillEffect = (s, hero, p, at) => {
  const o = at.other; if (!o) return;
  const k = 1 + num(p, 'pct', 40) / 100;
  o.vx *= k; o.vz *= k;
  s.announce('tempo', 'bump', hero, at.x, at.z, 1.2);
  const shot = s.shotOf(o) ?? s.shotOf(hero);
  if (shot) { shot.chain += num(p, 'chain', 1); s.g.events.emit('chain', { shotId: shot.id, chain: shot.chain }); }
};
