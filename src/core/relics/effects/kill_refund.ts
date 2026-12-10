import type { RelicEffect } from '../types';
import { num } from '../types';

/** onEnemyKill: every `kills` kills inside one shot give charges back. */
export const killRefund: RelicEffect = (c, p) => {
  const count = new Map<number, number>();
  c.on('onEnemyKill', (e) => {
    if (!e.shotId) return;
    const n = (count.get(e.shotId) ?? 0) + 1;
    count.set(e.shotId, n);
    if (n % num(p, 'kills', 3) !== 0) return;
    c.g.refundShot(e.shotId, 'relic', num(p, 'charges', 1));
  });
  c.sub('shotEnd', (e) => { count.delete(e.shotId); });
};
