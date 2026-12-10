import type { RelicEffect } from '../types';
import { num } from '../types';

/** onTireBounce: `count` shards fly at random enemies, `dmg` each. */
export const tireShards: RelicEffect = (c, p) => {
  c.on('onTireBounce', (e) => {
    if (e.bodyKind !== 'hero') return;
    const g = c.g;
    const live = g.world.bodies.filter((b) => b.kind !== 'hero' && b.hp > 0);
    if (live.length === 0) return;
    const chain = g.shots.get(e.shotId)?.chain ?? 1;
    for (let i = 0; i < num(p, 'count', 2); i++) g.skills.hurt(g.rng.pick(live), num(p, 'dmg', 20), 'skill', e.shotId, chain);
  });
};
