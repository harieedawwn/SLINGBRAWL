import type { RelicEffect } from '../types';
import { num } from '../types';

/** onTireBounce: a hero that bounces off a tyre gets `pct`% faster. */
export const tireBoost: RelicEffect = (c, p) => {
  c.on('onTireBounce', (e) => {
    if (e.bodyKind !== 'hero') return;
    const b = c.g.body(e.bodyId); if (!b) return;
    const k = 1 + num(p, 'pct', 25) / 100;
    b.vx *= k; b.vz *= k;
  });
};
