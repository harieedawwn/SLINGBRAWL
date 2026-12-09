import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: charges come back sooner. */
export const chargeRegen: RelicEffect = (c, p) => { c.g.mods.chargeRegenMul *= 1 - num(p, 'pct') / 100; };
