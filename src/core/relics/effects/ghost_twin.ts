import type { RelicEffect } from '../types';
import { num } from '../types';

/** onAllyBump: reaching chain x`minChain` sends a ghost copy of the striker out on the mirrored heading for `duration` s. */
export const ghostTwin: RelicEffect = (c, p) => {
  const given = new Set<number>();
  const ghosts: { id: number; t: number; shot: number }[] = [];
  c.on('onAllyBump', (e) => {
    if (e.chain < num(p, 'minChain', 3) || given.has(e.shotId)) return;
    const src = c.g.body(e.strikerId); if (!src) return;
    given.add(e.shotId);
    const g = c.g;
    const id = g.spawnGhost(src, e.shotId);
    ghosts.push({ id, t: num(p, 'duration', 2), shot: e.shotId });
  });
  c.sub('shotEnd', (e) => {
    given.delete(e.shotId);
    for (let i = ghosts.length - 1; i >= 0; i--) if ((ghosts[i] as { shot: number }).shot === e.shotId) { c.g.removeBody((ghosts[i] as { id: number }).id); ghosts.splice(i, 1); }
  });
  c.sub('tick', ({ dt }) => {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const gh = ghosts[i] as { id: number; t: number; shot: number };
      gh.t -= dt;
      if (gh.t <= 0 || !c.g.body(gh.id)) { c.g.removeBody(gh.id); ghosts.splice(i, 1); }
    }
  });
};
