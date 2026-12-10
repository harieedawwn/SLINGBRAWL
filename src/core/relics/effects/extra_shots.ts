import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: `shots` more shots in every wave (the run adds them when it sets the budget). */
export const extraShots: RelicEffect = (c, p) => { c.g.mods.extraShots += num(p, 'shots', 2); };
