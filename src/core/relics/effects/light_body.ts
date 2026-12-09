import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: less drag for heroes and harder direct hits. */
export const lightBody: RelicEffect = (c, p) => {
  c.g.mods.heroFrictionMul *= 1 - num(p, 'frictionPct') / 100;
  const k = 1 + num(p, 'dmgPct') / 100;
  c.hitMod(() => ({ mul: k }));
};
