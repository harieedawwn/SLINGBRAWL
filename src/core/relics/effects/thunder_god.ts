import type { RelicEffect } from '../types';
import { num } from '../types';

/** onAllyBump: at chain x`minChain` a bolt strikes the `targets` enemies with most HP (once per shot). */
export const thunderGod: RelicEffect = (c, p) => {
  const done = new Set<number>();
  c.on('onAllyBump', (e) => {
    if (e.chain < num(p, 'minChain', 8) || done.has(e.shotId)) return;
    done.add(e.shotId);
    const g = c.g;
    const top = g.world.bodies.filter((b) => b.kind !== 'hero' && b.hp > 0).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, num(p, 'targets', 3));
    for (const b of top) g.skills.hurt(b, num(p, 'dmg', 160), 'skill', e.shotId, e.chain);
  });
  c.sub('shotEnd', (e) => { done.delete(e.shotId); });
};
