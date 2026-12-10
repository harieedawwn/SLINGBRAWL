import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: enemy projectiles that touch the hero are batted back, and the first enemy hit is run through (frontal shields ignored). */
export const reflectPierce: SkillEffect = (s, hero, p) => {
  const k = 1 + num(p, 'knockbackPct', 40) / 100;
  s.announce('reflect_pierce', 'launch', hero, hero.x, hero.z, 0.9);
  const shot = s.shotOf(hero);
  if (shot) s.g.shieldBreak.add(shot.id);
  let pierced = false;
  s.arm(hero, {
    tick: () => {
      for (const pr of s.combat?.projectiles ?? []) {
        if (pr.deflected || Math.hypot(pr.x - hero.x, pr.z - hero.z) > hero.r + pr.r + num(p, 'reach', 0.4)) continue;
        const l = Math.hypot(pr.x - hero.x, pr.z - hero.z) || 1;
        const sp = Math.max(9, Math.hypot(pr.vx, pr.vz));
        pr.vx = ((pr.x - hero.x) / l) * sp; pr.vz = ((pr.z - hero.z) / l) * sp;
        pr.deflected = true; pr.shotId = hero.shotId; pr.chain = s.shotOf(hero)?.chain ?? 0;
        s.g.events.emit('deflect', { projectileId: pr.id, heroId: hero.defId, x: pr.x, z: pr.z });
      }
    },
    onEnemyHit: (e) => {
      if (e.heroBodyId !== hero.id || pierced) return;
      pierced = true;
      const en = s.g.body(e.enemyId);
      hero.vx = e.hvx; hero.vz = e.hvz;
      if (en) { en.vx *= k; en.vz *= k; }
      s.announce('reflect_pierce_hit', 'launch', hero, e.x, e.z, 1.1);
    },
  });
};
