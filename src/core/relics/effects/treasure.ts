import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: +`pct`% damage per `per` coins carried, up to `cap`%. */
export const treasure: RelicEffect = (c, p) => {
  c.hitMod(() => {
    const coins = c.g.run?.coins ?? 0;
    const pct = Math.min(num(p, 'cap', 60), Math.floor(coins / num(p, 'per', 100)) * num(p, 'pct', 6));
    return pct > 0 ? { mul: 1 + pct / 100 } : undefined;
  });
};
