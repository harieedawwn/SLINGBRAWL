import type { RelicEffect } from '../types';
import { num } from '../types';

interface Pool { x: number; z: number; t: number; acc: number }

/** Biển Lửa — onEnemyKill: a kill leaves a fire pool that burns for `duration` s; an enemy that dies inside a pool blows up and seeds another pool. */
export const fireSea: RelicEffect = (c, p) => {
  const pools: Pool[] = [];
  const radius = num(p, 'radius', 2.2);
  const max = num(p, 'maxPools', 8);
  const open = (x: number, z: number): void => {
    if (pools.length >= max) pools.shift();
    pools.push({ x, z, t: num(p, 'duration', 4), acc: 0 });
    c.g.events.emit('skill', { effect: 'gravity_well', slot: 'bump', heroId: '', bodyId: 0, shotId: 0, x, z, r: radius, dur: num(p, 'duration', 4) });
  };
  c.sub('waveStart', () => { pools.length = 0; });
  c.on('onEnemyKill', (e) => {
    const s = c.g.skills;
    const inFire = pools.some((q) => Math.hypot(q.x - e.x, q.z - e.z) <= radius);
    if (inFire) {
      c.g.events.emit('skill', { effect: 'delayed_bomb_boom', slot: 'bump', heroId: '', bodyId: 0, shotId: e.shotId, x: e.x, z: e.z, r: num(p, 'blastRadius', 2) });
      for (const b of s.enemiesNear(e.x, e.z, num(p, 'blastRadius', 2))) if (b.id !== e.enemyId) s.hurt(b, num(p, 'blast', 45), 'blast', e.shotId, 1);
    }
    open(e.x, e.z);
  });
  c.sub('tick', ({ dt }) => {
    for (let i = pools.length - 1; i >= 0; i--) {
      const q = pools[i] as Pool;
      q.t -= dt; q.acc += dt;
      if (q.t <= 0) { pools.splice(i, 1); continue; }
      if (q.acc < 0.5) continue;
      q.acc -= 0.5;
      for (const b of c.g.skills.enemiesNear(q.x, q.z, radius)) c.g.skills.hurt(b, num(p, 'dps', 16) * 0.5, 'blast', 0, 1);
    }
  });
};
