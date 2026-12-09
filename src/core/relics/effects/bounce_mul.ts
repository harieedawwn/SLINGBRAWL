import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: heroes bounce harder off walls and bumpers. */
export const bounceMul: RelicEffect = (c, p) => { c.g.mods.bounceMul *= 1 + num(p, 'pct') / 100; };
