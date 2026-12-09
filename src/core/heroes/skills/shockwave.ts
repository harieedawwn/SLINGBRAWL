import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: push enemies in `radius` away and bat enemy projectiles back when `reflectProjectiles`. */
export const shockwave: SkillEffect = (s, hero, p, at) => {
  const radius = num(p, 'radius', 2.6); const force = num(p, 'force', 9);
  s.announce('shockwave', 'bump', hero, at.x, at.z, radius);
  for (const e of s.enemiesNear(at.x, at.z, radius)) s.push(e, e.x - at.x, e.z - at.z, force);
  if (p.reflectProjectiles && s.combat) {
    const shot = s.shotOf(hero);
    for (const pr of s.combat.projectiles) {
      if (pr.deflected || Math.hypot(pr.x - at.x, pr.z - at.z) > radius) continue;
      const l = Math.hypot(pr.x - at.x, pr.z - at.z) || 1;
      const sp = Math.max(9, Math.hypot(pr.vx, pr.vz));
      pr.vx = ((pr.x - at.x) / l) * sp; pr.vz = ((pr.z - at.z) / l) * sp;
      pr.deflected = true; pr.shotId = shot?.id ?? 0; pr.chain = shot?.chain ?? 0;
      s.g.events.emit('deflect', { projectileId: pr.id, heroId: hero.defId, x: pr.x, z: pr.z });
    }
  }
};
