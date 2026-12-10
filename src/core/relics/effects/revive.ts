import type { RelicEffect } from '../types';
import { num } from '../types';

/** onTeamDown: once per run, the team bar comes back at `healPct` and every enemy is thrown away. */
export const revive: RelicEffect = (c, p) => {
  c.on('onTeamDown', () => {
    const g = c.g;
    if (p.once !== false && g.reviveUsed) return;
    g.reviveUsed = true;
    g.team.hp = Math.max(1, Math.round((g.team.max * num(p, 'healPct', 40)) / 100));
    if (g.combat) g.combat.over = false;
    const hs = g.skills.heroesOf();
    const cx = hs.reduce((s, h) => s + h.x, 0) / (hs.length || 1); const cz = hs.reduce((s, h) => s + h.z, 0) / (hs.length || 1);
    for (const e of g.world.bodies) {
      if (e.kind === 'hero' || e.hp <= 0) continue;
      e.driven = false;
      g.skills.push(e, e.x - cx, e.z - cz, 12);
    }
    g.events.emit('skill', { effect: 'revive', slot: 'bump', heroId: '', bodyId: 0, shotId: 0, x: cx, z: cz, r: 3.5 });
  });
};
