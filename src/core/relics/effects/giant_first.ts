import type { RelicEffect } from '../types';
import { num } from '../types';

/** onLaunch: the first shot of each wave makes the hero big and breaks shields. */
export const giantFirst: RelicEffect = (c, p) => {
  let ready = true;
  const grown = new Map<number, { body: number; r: number }>();
  c.sub('waveStart', () => { ready = true; });
  c.on('onLaunch', (e) => {
    if (!ready) return;
    ready = false;
    const b = c.g.body(e.bodyId); if (!b) return;
    grown.set(e.shotId, { body: b.id, r: b.r });
    b.r *= num(p, 'scale', 1.8);
    c.g.shieldBreak.add(e.shotId);
  });
  c.sub('shotEnd', (e) => {
    const g = grown.get(e.shotId); if (!g) return;
    grown.delete(e.shotId);
    const b = c.g.body(g.body); if (b) b.r = g.r;
    c.g.shieldBreak.delete(e.shotId);
  });
};
