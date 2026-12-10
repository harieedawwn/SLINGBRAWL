import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: drops `count` mini bombs along the flight path (one every `gap` u); each goes off after `fuse` s for `dmg` in `radius`. */
export const miniBombs: SkillEffect = (s, hero, p) => {
  let left = num(p, 'count', 2); const gap = num(p, 'gap', 1.6);
  let lx = hero.x; let lz = hero.z; let run = 0;
  const shot = s.shotOf(hero);
  s.announce('mini_bombs', 'launch', hero, hero.x, hero.z, 0.8);
  s.arm(hero, {
    tick: () => {
      if (left <= 0) return;
      run += Math.hypot(hero.x - lx, hero.z - lz); lx = hero.x; lz = hero.z;
      if (run < gap) return;
      run = 0; left--;
      const fuse = num(p, 'fuse', 0.6); const r = num(p, 'radius', 1.4);
      s.announce('delayed_bomb', 'launch', hero, hero.x, hero.z, r, { dur: fuse });
      s.addBomb({ delay: fuse, x: hero.x, z: hero.z, r, dmg: num(p, 'dmg', 12), shotId: shot?.id ?? 0, chain: shot?.chain ?? 1, heroBodyId: hero.id });
    },
  });
};
