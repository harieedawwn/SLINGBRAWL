import type { RelicEffect } from '../types';
import { num } from '../types';

/** Passive: a hit on the back of an enemy (hero moves the way it faces) does more damage. */
export const backDamage: RelicEffect = (c, p) => {
  c.hitMod((e, st) => {
    const sp = Math.hypot(e.hvx, e.hvz) || 1;
    if ((e.hvx / sp) * st.fx + (e.hvz / sp) * st.fz < 0.35) return;
    return { mul: 1 + num(p, 'pct') / 100 };
  });
};
