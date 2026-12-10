import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: rerolls and rest stop prices drop by `pct`% (never below 10% of full price). */
export const discount: RelicEffect = (c, p) => {
  const k = Math.max(0.1, 1 - num(p, 'pct', 20) / 100);
  c.g.mods.rerollMul *= k; c.g.mods.shopMul *= k;
};
