import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: every `n`-th contact (enemy, tyre or wall) fires a bolt at the nearest enemy for `dmg`. */
export const everyNZap: SkillEffect = (s, hero, p) => {
  const n = num(p, 'n', 2); let count = 0;
  s.announce('every_n_zap', 'launch', hero, hero.x, hero.z, 0.8);
  const touch = (): void => {
    if (++count % n !== 0) return;
    const e = s.nearestEnemy(hero.x, hero.z); if (!e) return;
    const shot = s.shotOf(hero);
    s.announce('lightning_link', 'bump', hero, hero.x, hero.z, 0.4, { x2: e.x, z2: e.z });
    s.hurt(e, num(p, 'dmg', 32), 'skill', shot?.id ?? 0, shot?.chain ?? 1);
  };
  s.arm(hero, {
    onEnemyHit: (e) => { if (e.heroBodyId === hero.id) touch(); },
    onWall: (e) => { if (e.bodyId === hero.id) touch(); },
    onBumper: (e) => { if (e.bodyId === hero.id) touch(); },
  });
};
