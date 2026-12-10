import type { RelicEffect } from '../types';
import { num } from '../types';

/** onAllyBump: the hero that was hit slides `pct`% harder. */
export const allySlide: RelicEffect = (c, p) => {
  c.on('onAllyBump', (e) => {
    const b = c.g.body(e.struckId); if (!b) return;
    const k = 1 + num(p, 'pct', 35) / 100;
    b.vx *= k; b.vz *= k;
  });
};
