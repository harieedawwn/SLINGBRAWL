import { setState } from '../../enemies/ai';
import type { RelicEffect } from '../types';
import { num } from '../types';

/** When the team shield breaks, nearby enemies are thrown away and stunned. */
export const shieldBurst: RelicEffect = (c, p) => {
  let last = 0;
  c.sub('tick', () => {
    const sh = c.g.team.shield;
    if (last > 0 && sh <= 0) {
      const g = c.g;
      const hs = g.skills.heroesOf();
      const cx = hs.reduce((s, h) => s + h.x, 0) / (hs.length || 1); const cz = hs.reduce((s, h) => s + h.z, 0) / (hs.length || 1);
      for (const e of g.skills.enemiesNear(cx, cz, num(p, 'radius', 4))) {
        g.skills.push(e, e.x - cx, e.z - cz, num(p, 'speed', 10));
        const st = g.combat?.ai.get(e.id);
        if (st && e.kind !== 'boss') setState(st, 'stun', num(p, 'stun', 1.2));
      }
      g.events.emit('skill', { effect: 'shockwave', slot: 'bump', heroId: '', bodyId: 0, shotId: 0, x: cx, z: cz, r: num(p, 'radius', 4) });
    }
    last = sh;
  });
};
