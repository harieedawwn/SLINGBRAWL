import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: a free Common/Rare pick at the start of every new biome. */
export const giftBox: RelicEffect = (c, p) => { c.g.mods.giftPicks += num(p, 'picks', 1); };
