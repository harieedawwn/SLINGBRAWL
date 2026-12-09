import type { RelicEffect } from '../types';
import { num } from '../types';

/** From chain x`minChain`, every direct hit of the shot is a crit. */
export const chainCrit: RelicEffect = (c, p) => {
  const min = num(p, 'minChain', 3);
  c.hitMod((e) => (e.chain >= min ? { crit: true } : undefined));
};
