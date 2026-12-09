import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: more coins from kills, cheaper rerolls. */
export const coinMul: RelicEffect = (c, p) => {
  c.g.mods.coinMul *= 1 + num(p, 'pct') / 100;
  c.g.mods.rerollMul *= 1 - num(p, 'rerollPct') / 100;
};
