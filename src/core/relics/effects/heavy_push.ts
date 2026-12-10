import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive mass and knockback; a wall slam does `slamDmg` more. */
export const heavyPush: RelicEffect = (c, p) => {
  c.g.mods.heroMassMul *= 1 + num(p, 'massPct') / 100;
  c.g.mods.knockbackMul *= 1 + num(p, 'knockPct') / 100;
  c.on('onWallSlam', (e) => {
    const b = c.g.body(e.enemyId); if (!b) return;
    c.g.skills.hurt(b, num(p, 'slamDmg', 35), 'skill', e.shotId, c.g.shots.get(e.shotId)?.chain ?? 1);
  });
};
