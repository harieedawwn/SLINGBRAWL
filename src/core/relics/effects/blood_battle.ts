import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: shots paid with HP (no shots left) hit `mulPct`% harder and cost `costSubPct` points less. */
export const bloodBattle: RelicEffect = (c, p) => {
  c.g.mods.overdraftSub += num(p, 'costSubPct', 4);
  const k = 1 + num(p, 'mulPct', 80) / 100;
  c.hitMod(() => (c.g.overdraftN > 0 && c.g.charges <= 0 ? { mul: k } : undefined));
};
