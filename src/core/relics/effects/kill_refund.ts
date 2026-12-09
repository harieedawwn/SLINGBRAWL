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
    const g = c.g;
    if (g.charges >= g.bal.charges.max) return;
    g.charges = Math.min(g.bal.charges.max, g.charges + num(p, 'charges', 1));
    g.events.emit('charge', { charges: g.charges, reason: 'refund' });
  });
  c.sub('shotEnd', (e) => { count.delete(e.shotId); });
};
