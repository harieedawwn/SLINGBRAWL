import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: an arc between the other two squad heroes (or this hero and the striker) hurts enemies along the line. */
export const lightningLink: SkillEffect = (s, hero, p, at) => {
  const dmg = num(p, 'dmg', 14); const width = num(p, 'width', 0.5);
  let others = s.heroesOf().filter((b) => b.id !== hero.id);
  if (others.length < 2) others = [hero, ...(at.other ? [at.other] : others)].slice(0, 2);
  const [a, b] = others; if (!a || !b) return;
  s.announce('lightning_link', 'bump', hero, a.x, a.z, width, { x2: b.x, z2: b.z });
  const ex = b.x - a.x; const ez = b.z - a.z; const len2 = ex * ex + ez * ez || 1;
  const shot = s.shotOf(hero);
  for (const e of s.g.world.bodies) {
    if (e.kind === 'hero' || e.hp <= 0) continue;
    const t = Math.max(0, Math.min(1, ((e.x - a.x) * ex + (e.z - a.z) * ez) / len2));
    if (Math.hypot(e.x - (a.x + ex * t), e.z - (a.z + ez * t)) <= width + e.r) s.hurt(e, dmg, 'skill', shot?.id ?? 0, shot?.chain ?? 1);
  }
};
