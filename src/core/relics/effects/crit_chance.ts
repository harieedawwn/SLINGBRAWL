import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: each direct hit has `pct`% to crit for +`mulPct`% damage (seeded roll, so a seeded run replays). */
export const critChance: RelicEffect = (c, p) => {
  const chance = Math.min(100, num(p, 'pct', 18)) / 100;
  const k = 1 + num(p, 'mulPct', 75) / 100;
  c.hitMod(() => (c.g.rng.next() < chance ? { mul: k, crit: true } : undefined));
};
