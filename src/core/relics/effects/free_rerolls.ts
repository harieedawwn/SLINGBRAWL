import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: `n` free rerolls in every draft. */
export const freeRerolls: RelicEffect = (c, p) => { c.g.mods.freeRerolls += num(p, 'n', 2); };
