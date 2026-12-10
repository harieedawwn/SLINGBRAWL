import type { RelicEffect } from '../types';
import { num } from '../types';

interface Link { a: number; b: number; t: number; hit: Map<number, number> }

/** onAllyBump: the two bumped heroes are tied by a rubber band; enemies crossing it take damage and bounce off. */
export const tether: RelicEffect = (c, p) => {
  const links: Link[] = [];
  const dur = num(p, 'duration', 3); const dmg = num(p, 'dmg', 8);
  c.on('onAllyBump', (e) => {
    const a = c.g.body(e.strikerId); const b = c.g.body(e.struckId); if (!a || !b) return;
    const old = links.findIndex((l) => (l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id));
    if (old >= 0) links.splice(old, 1);
    links.push({ a: a.id, b: b.id, t: dur, hit: new Map() });
    c.g.events.emit('skill', { effect: 'tether', slot: 'bump', heroId: a.defId, bodyId: a.id, shotId: e.shotId, x: a.x, z: a.z, r: 0.2, x2: b.x, z2: b.z, dur });
  });
  c.sub('waveStart', () => { links.length = 0; });
  c.sub('tick', ({ dt }) => {
    const g = c.g;
    for (let i = links.length - 1; i >= 0; i--) {
      const l = links[i] as Link;
      const a = g.body(l.a); const b = g.body(l.b);
      l.t -= dt;
      if (!a || !b || l.t <= 0) { links.splice(i, 1); continue; }
      for (const [id, cd] of l.hit) { if (cd - dt <= 0) l.hit.delete(id); else l.hit.set(id, cd - dt); }
      const ex = b.x - a.x; const ez = b.z - a.z; const len2 = ex * ex + ez * ez || 1;
      for (const e of g.world.bodies) {
        if (e.kind === 'hero' || e.hp <= 0 || l.hit.has(e.id)) continue;
        const k = Math.max(0, Math.min(1, ((e.x - a.x) * ex + (e.z - a.z) * ez) / len2));
        const px = a.x + ex * k; const pz = a.z + ez * k;
        if (Math.hypot(e.x - px, e.z - pz) > e.r + 0.08) continue;
        l.hit.set(e.id, 0.6);
        g.skills.hurt(e, dmg, 'skill', a.shotId || b.shotId, g.shots.get(a.shotId || b.shotId)?.chain ?? 1);
        g.skills.push(e, e.x - px, e.z - pz, 5);
      }
    }
  });
};
