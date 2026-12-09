import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: the first `bounces` wall bounces keep full speed. */
export const noWallLoss: SkillEffect = (s, hero, p) => {
  let left = num(p, 'bounces', 3);
  s.announce('no_wall_loss', 'launch', hero, hero.x, hero.z, 0.8);
  s.arm(hero, {
    onWall: (e) => {
      if (e.bodyId !== hero.id || left <= 0) return;
      left--;
      const vn = hero.vx * e.nx + hero.vz * e.nz; // normal speed after the bounce
      const add = e.speed - vn;
      if (add > 0) { hero.vx += e.nx * add; hero.vz += e.nz * add; }
      s.announce('no_wall_loss_hit', 'launch', hero, e.x, e.z, 0.9);
    },
  });
};
