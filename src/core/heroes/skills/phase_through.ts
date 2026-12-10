import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Launch: for `span` s the hero passes through normal enemies (still hurting them, +`critPct`% damage) and shoves them `knockPct`% as hard. */
export const phaseThrough: SkillEffect = (s, hero, p) => {
  const until = s.g.t + num(p, 'span', 0.35);
  s.phase.set(hero.id, until);
  s.hitScale.set(hero.id, 1 + num(p, 'critPct', 25) / 100);
  s.announce('phase_through', 'launch', hero, hero.x, hero.z, 0.9, { dur: num(p, 'span', 0.35) });
  s.arm(hero, {
    tick: () => { if (s.g.t >= until && s.hitScale.has(hero.id)) s.hitScale.delete(hero.id); },
    onEnemyHit: (e) => {
      if (e.heroBodyId !== hero.id) return;
      const en = s.g.body(e.enemyId); const k = num(p, 'knockPct', 60) / 100;
      if (en) { en.vx *= k; en.vz *= k; }
    },
  });
};
