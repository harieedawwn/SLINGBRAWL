import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWallBounce: every `every` bounces of one shot a bird sweeps the lane the hero is in, hurting everything on it. */
export const thunderBird: RelicEffect = (c, p) => {
  const bounces = new Map<number, number>();
  c.on('onWallBounce', (e) => {
    if (e.bodyKind !== 'hero' || !e.shotId) return;
    const n = (bounces.get(e.shotId) ?? 0) + 1;
    bounces.set(e.shotId, n);
    if (n % num(p, 'every', 5) !== 0) return;
    const g = c.g; const chain = g.shots.get(e.shotId)?.chain ?? 1;
    const band = num(p, 'band', 1.3);
    for (const b of g.world.bodies) {
      if (b.kind === 'hero' || b.hp <= 0 || Math.abs(b.z - e.z) > band + b.r) continue;
      g.skills.hurt(b, num(p, 'dmg', 40), 'skill', e.shotId, chain);
    }
    g.events.emit('skill', { effect: 'lightning_link', slot: 'bump', heroId: '', bodyId: e.bodyId, shotId: e.shotId, x: -g.world.w / 2, z: e.z, r: 0.3, x2: g.world.w / 2, z2: e.z, dur: 0.4 });
  });
  c.sub('shotEnd', (e) => { bounces.delete(e.shotId); });
};
