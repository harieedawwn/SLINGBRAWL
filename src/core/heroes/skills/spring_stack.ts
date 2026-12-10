import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: first hit lands at `firstMul`% damage; every wall or tyre bounce restores speed and adds `pct`% damage (up to `max` stacks). */
export const springStack: SkillEffect = (s, hero, p) => {
  const per = num(p, 'pct', 12); const max = num(p, 'max', 5);
  let stacks = 0;
  s.hitScale.set(hero.id, num(p, 'firstMul', 80) / 100);
  s.announce('spring_stack', 'launch', hero, hero.x, hero.z, 0.8);
  const gain = (x: number, z: number, speed: number, nx: number, nz: number): void => {
    if (stacks < max) stacks++;
    s.hitScale.set(hero.id, 1 + (stacks * per) / 100);
    const add = speed - (hero.vx * nx + hero.vz * nz);
    if (add > 0) { hero.vx += nx * add; hero.vz += nz * add; }
    s.announce('spring_stack_hit', 'launch', hero, x, z, 0.8 + stacks * 0.1);
  };
  s.arm(hero, {
    onWall: (e) => { if (e.bodyId === hero.id) gain(e.x, e.z, e.speed, e.nx, e.nz); },
    onBumper: (e) => {
      if (e.bodyId !== hero.id) return;
      const l = Math.hypot(hero.x - e.x, hero.z - e.z) || 1;
      gain(e.x, e.z, e.speed, (hero.x - e.x) / l, (hero.z - e.z) / l);
    },
  });
};
