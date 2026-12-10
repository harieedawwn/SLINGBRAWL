import type { RelicEffect } from '../types';
import { num } from '../types';

/** Bão Sét — onWallBounce: a hero's wall bounce throws `bolts` bolts, each one jumping on to the nearest enemy not yet struck. */
export const stormChain: RelicEffect = (c, p) => {
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero') return;
    const g = c.g; const chain = g.shots.get(e.shotId)?.chain ?? 1;
    let from = { x: e.x, z: e.z };
    const hit = new Set<number>();
    for (let i = 0; i < num(p, 'bolts', 3); i++) {
      const next = g.world.bodies
        .filter((b) => b.kind !== 'hero' && b.hp > 0 && !hit.has(b.id))
        .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z) || a.id - b.id)[0];
      if (!next) break;
      hit.add(next.id);
      g.events.emit('skill', { effect: 'lightning_link', slot: 'bump', heroId: '', bodyId: e.bodyId, shotId: e.shotId, x: from.x, z: from.z, r: 0.25, x2: next.x, z2: next.z, dur: 0.3 });
      g.skills.hurt(next, num(p, 'dmg', 26), 'skill', e.shotId, chain);
      from = { x: next.x, z: next.z };
    }
  });
};
