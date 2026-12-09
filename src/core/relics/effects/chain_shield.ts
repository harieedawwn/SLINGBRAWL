import type { RelicEffect } from '../types';
import { num } from '../types';

/** onAllyBump: reaching chain x`minChain` gives the team a shield, once per shot. */
export const chainShield: RelicEffect = (c, p) => {
  const given = new Set<number>();
  c.on('onAllyBump', (e) => {
    if (e.chain < num(p, 'minChain', 3) || given.has(e.shotId)) return;
    given.add(e.shotId);
    c.g.team.shield += num(p, 'shield', 15);
  });
  c.sub('shotEnd', (e) => { given.delete(e.shotId); });
};
