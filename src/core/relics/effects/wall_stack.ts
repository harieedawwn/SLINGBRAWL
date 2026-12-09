import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWallBounce: a flying hero gets faster and hits harder per bounce, up to `maxStacks`. Stacks live for one shot. */
export const wallStack: RelicEffect = (c, p) => {
  const stacks = new Map<number, number>();
  const max = num(p, 'maxStacks', 3);
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId) return;
    const n = stacks.get(e.shotId) ?? 0;
    if (n >= max) return;
    stacks.set(e.shotId, n + 1);
    const b = c.g.body(e.bodyId); if (!b) return;
    const k = 1 + num(p, 'speedPct') / 100;
    b.vx *= k; b.vz *= k;
  });
  c.hitMod((e) => {
    const n = stacks.get(e.shotId) ?? 0;
    return n > 0 ? { mul: 1 + (num(p, 'dmgPct') / 100) * n } : undefined;
  });
  c.sub('shotEnd', (e) => { stacks.delete(e.shotId); });
};
