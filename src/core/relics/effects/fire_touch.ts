import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyHit: the enemy burns for `seconds`, taking `dps` per second (re-hit refreshes, never stacks). */
export const fireTouch: RelicEffect = (c, p) => {
  const burn = new Map<number, { t: number; acc: number; shot: number }>();
  c.on('onEnemyHit', (e) => { burn.set(e.enemyId, { t: num(p, 'seconds', 3), acc: 0, shot: e.shotId }); });
  c.sub('tick', ({ dt }) => {
    for (const [id, b] of burn) {
      const body = c.g.body(id);
      if (!body || body.hp <= 0) { burn.delete(id); continue; }
      b.t -= dt; b.acc += dt;
      if (b.acc >= 0.5) { b.acc -= 0.5; c.g.skills.hurt(body, num(p, 'dps', 18) / 2, 'skill', b.shot, 1); }
      if (b.t <= 0) burn.delete(id);
    }
  });
  c.sub('waveStart', () => { burn.clear(); });
};
