import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: under `hpPct`% team HP, hits do `dmgPct`% more. */
export const lastBastion: RelicEffect = (c, p) => {
  const k = 1 + num(p, 'dmgPct', 30) / 100;
  c.hitMod(() => (c.g.team.hp < (c.g.team.max * num(p, 'hpPct', 40)) / 100 ? { mul: k } : undefined));
};
