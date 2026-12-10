import type { FireLane } from '../../events';
import type { Body } from '../../sim/types';
import { numOf, setState } from '../ai';
import type { BossBrain } from './boss';
import { BOSS_ATTACKS, type BossAttack } from './registry';

interface Active { lane: FireLane; t: number; dmg: number; hit: Set<number> }
interface Mem { picked?: FireLane[]; active?: Active[] }
const memOf = (br: BossBrain): Mem => br.mem as Mem;

const SPIN_TIME = 1.0;

function heroesOf(bodies: Body[]): Body[] { return bodies.filter((b) => b.kind === 'hero'); }

/** Fire lanes: bands across the court, alternating along x and along z, centred on where the heroes stand. */
BOSS_ATTACKS.fire_lanes = {
  pick(c, _b, a, br) {
    const w = c.g.world; const hs = heroesOf(w.bodies);
    const n = Math.max(1, numOf(a.count, 2)); const width = numOf(a.width, 0.9);
    const lanes: FireLane[] = [];
    for (let i = 0; i < n; i++) {
      const h = hs[(i + br.next) % Math.max(1, hs.length)];
      const axis = i % 2 === 0 ? 'z' : 'x';
      const lim = (axis === 'z' ? w.d : w.w) / 2 - width / 2;
      const raw = axis === 'z' ? (h?.z ?? 0) : (h?.x ?? 0);
      lanes.push({ axis, c: Math.max(-lim, Math.min(lim, raw)), w: width });
    }
    memOf(br).picked = lanes;
    return lanes.map((l) => (l.axis === 'z' ? { x: 0, z: l.c } : { x: l.c, z: 0 }));
  },
  lanes: (br) => memOf(br).picked,
  ring: (_a, b) => b.r * 1.5,
  fire(c, b, st, br) {
    const a = br.cur as BossAttack; const m = memOf(br);
    const dur = numOf(a.duration, 1.5); const dmg = numOf(a.dmg, 12);
    const lanes = m.picked ?? [];
    (m.active ??= []).push(...lanes.map((lane) => ({ lane, t: dur, dmg, hit: new Set<number>() })));
    c.g.events.emit('bossFire', { enemyId: b.id, lanes: lanes.map((l) => ({ ...l })), dur });
    c.g.events.emit('attack', { enemyId: b.id, enemyDef: br.def.id, kind: 'puddles', x: b.x, z: b.z, r: b.r });
    setState(st, 'recover', 0.8);
  },
  tick(c, br, dt) {
    const m = memOf(br); if (!m.active?.length) return;
    const heroes = heroesOf(c.g.world.bodies);
    for (let i = m.active.length - 1; i >= 0; i--) {
      const f = m.active[i]!;
      f.t -= dt;
      for (const h of heroes) {
        if (f.hit.has(h.id)) continue;
        const off = Math.abs((f.lane.axis === 'z' ? h.z : h.x) - f.lane.c);
        if (off > f.lane.w / 2 + h.r * 0.6) continue;
        f.hit.add(h.id);
        c.damageTeam(f.dmg, h, h.x, h.z);
      }
      if (f.t <= 0) m.active.splice(i, 1);
    }
  },
};

/** Spin, pull the heroes in, then blast them out and sit stunned (bonus damage) for a moment. */
BOSS_ATTACKS.spin_pull_blast = {
  pick: () => [],
  ring: (a) => numOf(a.pullRadius, 5),
  fire(_c, _b, st) {
    setState(st, 'attack', SPIN_TIME);
  },
  run(c, b, st, br, dt) {
    const a = br.cur as BossAttack;
    b.vx = b.vz = 0;
    const R = numOf(a.pullRadius, 5); const pull = numOf(a.pull, 4);
    for (const h of heroesOf(c.g.world.bodies)) {
      const dx = b.x - h.x; const dz = b.z - h.z; const d = Math.hypot(dx, dz);
      if (d > R || d < b.r + h.r) continue;
      // positional pull: a velocity nudge this small would be eaten by the stop threshold
      h.x += (dx / d) * pull * dt; h.z += (dz / d) * pull * dt;
    }
    if (st.t < st.dur) return;
    const BR = numOf(a.blastRadius, 3); const push = numOf(a.push, 14);
    let hurt = false;
    for (const h of heroesOf(c.g.world.bodies)) {
      const dx = h.x - b.x; const dz = h.z - b.z; const d = Math.hypot(dx, dz) || 1;
      if (d > BR + h.r + b.r) continue;
      h.vx += (dx / d) * push; h.vz += (dz / d) * push;
      if (!hurt) hurt = c.damageTeam(numOf(a.dmg, 15), h, h.x, h.z);
    }
    c.g.events.emit('attack', { enemyId: b.id, enemyDef: br.def.id, kind: 'blast', x: b.x, z: b.z, r: BR + b.r });
    br.vulnPct = numOf(a.vulnerablePct, 50);
    st.locked = false;
    setState(st, 'stun', numOf(a.vulnerable, 2));
  },
};
