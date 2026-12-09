import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive-style: interrupts hit harder and stun longer. */
export const interruptBoost: RelicEffect = (c, p) => {
  c.g.mods.stunAdd += num(p, 'stunAdd', 1);
  c.hitMod((_e, _st, info) => (info.interrupt ? { mul: 1 + num(p, 'critPct') / 100 } : undefined));
};
