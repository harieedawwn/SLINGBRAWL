import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: for `duration` s a bolt joins this hero and the striker and burns every enemy it crosses (once each). */
export const tetherZap: SkillEffect = (s, hero, p, at) => {
  const o = at.other; if (!o) return;
  const dur = num(p, 'duration', 0.6); const width = num(p, 'width', 0.5); const dmg = num(p, 'dmg', 14);
  const shot = s.shotOf(o) ?? s.shotOf(hero);
  const hit = new Set<number>();
  s.announce('lightning_link', 'bump', hero, hero.x, hero.z, width, { x2: o.x, z2: o.z, dur });
  s.arm(hero, {
    inShot: false, until: s.g.t + dur,
    tick: () => {
      const ex = o.x - hero.x; const ez = o.z - hero.z; const len2 = ex * ex + ez * ez || 1;
      for (const e of s.g.world.bodies) {
        if (e.kind === 'hero' || e.hp <= 0 || hit.has(e.id)) continue;
        const t = Math.max(0, Math.min(1, ((e.x - hero.x) * ex + (e.z - hero.z) * ez) / len2));
        if (Math.hypot(e.x - (hero.x + ex * t), e.z - (hero.z + ez * t)) <= width + e.r) { hit.add(e.id); s.hurt(e, dmg, 'skill', shot?.id ?? 0, shot?.chain ?? 1); }
      }
    },
  });
};
