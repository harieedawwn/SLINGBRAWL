import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: every direct hit does `pct`% more. */
export const hitMul: RelicEffect = (c, p) => {
  const k = 1 + num(p, 'pct') / 100;
  c.hitMod(() => ({ mul: k }));
};
