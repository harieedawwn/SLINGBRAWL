import type { RelicEffect } from '../types';

/** onWallBounce: the first left/right wall hit of a shot sends the hero out of the opposite wall instead. */
export const wallWarp: RelicEffect = (c) => {
  const done = new Set<number>();
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId || done.has(e.shotId) || Math.abs(e.nx) < 0.5) return;
    const b = c.g.body(e.bodyId); if (!b) return;
    done.add(e.shotId);
    const hx = c.g.world.w / 2;
    b.vx = -b.vx; // undo the bounce: keep flying the same way
    b.x = e.nx > 0 ? hx - b.r - 0.05 : -hx + b.r + 0.05;
    c.g.events.emit('skill', { effect: 'wall_warp', slot: 'bump', heroId: b.defId, bodyId: b.id, shotId: e.shotId, x: b.x, z: b.z, r: 0.9 });
  });
  c.sub('shotEnd', (e) => { done.delete(e.shotId); });
};
