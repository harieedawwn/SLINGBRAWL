import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: heavier heroes, and the team bar takes less damage. */
export const heavyBody: RelicEffect = (c, p) => {
  c.g.mods.heroMassMul *= 1 + num(p, 'massPct') / 100;
  c.g.mods.damageTakenMul *= 1 - num(p, 'dmgTakenPct') / 100;
};
