import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: team max HP + `hpAdd` (the engine heals that much on pick, plus `pickHealPct`). */
export const maxHp: RelicEffect = (c, p) => { c.g.mods.maxHpAdd += num(p, 'hpAdd', 40); };
