import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: the aim line is `pct`% longer (the view reads `mods.aimMul`). */
export const aimMul: RelicEffect = (c, p) => { c.g.mods.aimMul *= 1 + num(p, 'pct', 50) / 100; };
