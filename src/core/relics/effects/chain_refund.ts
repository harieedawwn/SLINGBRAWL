import type { RelicEffect } from '../types';
import { num } from '../types';

/** onAllyBump: reaching chain x`minChain` gives `charges` shot(s) back (once per shot; the budget cap still applies). */
export const chainRefund: RelicEffect = (c, p) => {
  const done = new Set<number>();
  c.on('onAllyBump', (e) => {
    if (e.chain < num(p, 'minChain', 5) || done.has(e.shotId)) return;
    done.add(e.shotId);
    c.g.refundShot(e.shotId, 'relic', num(p, 'charges', 1));
  });
  c.sub('shotEnd', (e) => { done.delete(e.shotId); });
};
