import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: drops a cold patch every 0.45 u of flight; enemies in it walk `slowPct`% slower for `duration` s. */
export const frostTrail: SkillEffect = (s, hero, p) => {
  const pct = num(p, 'slowPct', 40); const life = num(p, 'duration', 3);
  s.announce('frost_trail', 'launch', hero, hero.x, hero.z, 0.6);
  let acc = 0; let lx = hero.x; let lz = hero.z;
  s.arm(hero, {
    tick: () => {
      acc += Math.hypot(hero.x - lx, hero.z - lz); lx = hero.x; lz = hero.z;
      if (acc < 0.45) return;
      acc = 0;
      s.addSlowZone(hero.x, hero.z, 0.65, pct, life);
    },
  });
};
