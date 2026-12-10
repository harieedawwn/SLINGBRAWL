import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Bump: the striker's heading turns toward the nearest enemy within `deg` degrees of where it is already going. */
export const aimAlly: SkillEffect = (s, hero, p, at) => {
  const o = at.other; if (!o) return;
  const sp = Math.hypot(o.vx, o.vz); if (sp < 0.5) return;
  const lim = (num(p, 'deg', 45) * Math.PI) / 180;
  const h = Math.atan2(o.vz, o.vx);
  let best: { a: number; d: number } | undefined;
  for (const e of s.g.world.bodies) {
    if (e.kind === 'hero' || e.hp <= 0) continue;
    const a = Math.atan2(e.z - o.z, e.x - o.x);
    let da = a - h; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const d = Math.hypot(e.x - o.x, e.z - o.z);
    if (Math.abs(da) <= lim && (!best || d < best.d)) best = { a, d };
  }
  s.announce('aim_ally', 'bump', hero, at.x, at.z, 1.2);
  if (best) { o.vx = Math.cos(best.a) * sp; o.vz = Math.sin(best.a) * sp; }
};
