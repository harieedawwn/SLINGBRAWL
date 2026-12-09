import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: the path bends `deg` degrees over the first 0.8 s, toward the nearest enemy side (else toward the court's centre line). */
export const curve: SkillEffect = (s, hero, p) => {
  const total = (num(p, 'deg', 25) * Math.PI) / 180; const dur = 0.8;
  const sp0 = Math.hypot(hero.vx, hero.vz) || 1;
  const dx = hero.vx / sp0; const dz = hero.vz / sp0;
  let sign = hero.z > 0 ? 1 : -1; // turning by +angle moves a +x heading toward +z
  let best = Infinity;
  for (const e of s.g.world.bodies) {
    if (e.kind === 'hero') continue;
    const d = Math.hypot(e.x - hero.x, e.z - hero.z);
    const along = (e.x - hero.x) * dx + (e.z - hero.z) * dz;
    if (along > 0 && d < best) { best = d; sign = (dx * (e.z - hero.z) - dz * (e.x - hero.x)) >= 0 ? 1 : -1; }
  }
  if (best === Infinity) sign = (dx * (0 - hero.z) - dz * (0 - hero.x)) >= 0 ? 1 : -1;
  s.announce('curve', 'launch', hero, hero.x, hero.z, 0.8);
  let done = 0;
  s.arm(hero, {
    tick: (dt) => {
      if (done >= dur) return;
      const step = Math.min(dt, dur - done); done += step;
      const a = sign * total * (step / dur);
      const c = Math.cos(a); const sn = Math.sin(a);
      const vx = hero.vx; const vz = hero.vz;
      hero.vx = vx * c - vz * sn; hero.vz = vx * sn + vz * c;
    },
  });
};
