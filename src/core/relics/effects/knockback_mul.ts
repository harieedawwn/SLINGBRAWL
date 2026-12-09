import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: enemies fly off faster after a hero hit. */
export const knockbackMul: RelicEffect = (c, p) => { c.g.mods.knockbackMul *= 1 + num(p, 'pct') / 100; };
