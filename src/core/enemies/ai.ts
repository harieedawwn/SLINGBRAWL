import type { EnemyDef } from '../../data/schema';
import type { Combat } from '../combat/combat';
import type { Body } from '../sim/types';

export type AiState = 'approach' | 'windup' | 'attack' | 'recover' | 'cooldown' | 'stun';

/** Per-enemy state machine record: approach -> windup -> attack -> recover -> cooldown -> approach. */
export interface EnemyAI {
  id: number;
  def: EnemyDef;
  state: AiState;
  t: number;
  dur: number;
  /** Facing / attack lane (unit vector). Frozen once `locked` so the lane is fair to dodge. */
  fx: number; fz: number;
  locked: boolean;
  hitDone: boolean;
  hpMax: number;
  /** Shot that last knocked this enemy and its chain at that time (wall-slam / domino attribution). */
  knockShot: number;
  knockChain: number;
  done: boolean;
}

export function newAI(b: Body, def: EnemyDef): EnemyAI {
  return {
    id: b.id, def, state: 'cooldown', t: 0, dur: 0.6, fx: -1, fz: 0, locked: false, hitDone: false,
    hpMax: b.hp, knockShot: 0, knockChain: 0, done: false,
  };
}

export const numOf = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Walk direction that slides around a bumper standing between the enemy and its target (the centre hydrant, tyres). */
function detour(c: Combat, b: Body, dx: number, dz: number, dist: number): [number, number] {
  let ox = 0; let oz = 0;
  for (const bp of c.g.world.bumpers) {
    const cx = bp.x - b.x; const cz = bp.z - b.z;
    const along = cx * dx + cz * dz;
    if (along <= 0 || along > dist) continue;
    const side = cx * -dz + cz * dx; // + = bumper on the left of the path
    const clear = bp.r + b.r + 0.4;
    if (Math.abs(side) >= clear) continue;
    const k = 1 - Math.abs(side) / clear;
    const m = 0.6 + k;
    if (side >= 0) { ox += dz * m; oz -= dx * m; } else { ox -= dz * m; oz += dx * m; }
  }
  if (ox === 0 && oz === 0) return [dx, dz];
  const x = dx + ox; const z = dz + oz; const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
}

export function trait(def: EnemyDef, key: string): unknown { return def.traits?.[key]; }

function nearestHero(c: Combat, b: Body): Body | undefined {
  let best: Body | undefined; let bd = Infinity;
  for (const o of c.g.world.bodies) {
    if (o.kind !== 'hero') continue;
    const d = (o.x - b.x) ** 2 + (o.z - b.z) ** 2;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

function cooldownDur(c: Combat, st: EnemyAI): number {
  const cd = st.def.attack.cooldown ?? [0, 0];
  return c.g.rng.range(cd[0], cd[1]);
}

function setState(st: EnemyAI, s: AiState, dur: number): void { st.state = s; st.t = 0; st.dur = dur; }

/** One substep of AI for one enemy. Does nothing while the enemy is dead. */
export function tickEnemy(c: Combat, b: Body, st: EnemyAI, dt: number): void {
  if (st.done) return;
  const atk = st.def.attack;
  const kind = atk.kind;
  if (st.state !== 'approach') st.t += dt;

  if (b.knock > 0) {
    // Knockback suspends the AI. A lit fuse keeps burning; other wind-ups and dashes are cancelled.
    b.driven = false;
    if (st.state === 'windup' && kind === 'fuse') { if (st.t >= st.dur) c.explode(b, st); return; }
    if (st.state === 'windup' || st.state === 'attack') setState(st, 'cooldown', cooldownDur(c, st));
    return;
  }
  // Frozen: the AI sleeps and the body is a plain slidable ball until it thaws.
  if (c.g.skills.isFrozen(b.id)) {
    b.driven = false;
    if (st.state === 'windup' || st.state === 'attack') { st.locked = false; setState(st, 'cooldown', cooldownDur(c, st)); }
    return;
  }
  b.driven = true;

  const hero = nearestHero(c, b);
  const steer = (): number => {
    if (!hero) return Infinity;
    const dx = hero.x - b.x; const dz = hero.z - b.z; const d = Math.hypot(dx, dz);
    if (d > 1e-6 && !st.locked) { st.fx = dx / d; st.fz = dz / d; }
    return d;
  };

  switch (st.state) {
    case 'approach': {
      const d = steer();
      if (!hero) { b.vx = b.vz = 0; return; }
      const press = c.pressing;
      if (d <= st.def.range * (press ? c.bal.idle.rangeMul : 1)) {
        setState(st, 'windup', atk.telegraph * c.telegraphMul);
        st.locked = false; st.hitDone = false;
        b.vx = b.vz = 0;
        c.g.events.emit('windupStart', { enemyId: b.id, enemyDef: st.def.id });
      } else {
        const w = st.def.walk * c.walkMul * c.g.skills.walkMul(b.id) * (press ? c.bal.idle.walkMul : 1);
        const [wx, wz] = detour(c, b, st.fx, st.fz, d);
        b.vx = wx * w; b.vz = wz * w;
      }
      return;
    }
    case 'windup': {
      b.vx = b.vz = 0;
      steer();
      if (st.t >= st.dur * 0.8) st.locked = true;
      if (st.t < st.dur) return;
      st.locked = true;
      if (kind === 'dash') {
        setState(st, 'attack', numOf(atk.dashTime, 0.3));
        c.g.events.emit('attack', { enemyId: b.id, enemyDef: st.def.id, kind, x: b.x, z: b.z, r: b.r });
      } else if (kind === 'spit') {
        c.spit(b, st);
        setState(st, 'recover', atk.recover ?? 0.8);
      } else if (kind === 'burst') {
        c.burst(b, st);
        setState(st, 'recover', atk.recover ?? 0.8);
      } else c.explode(b, st);
      return;
    }
    case 'attack': {
      const sp = numOf(atk.dashSpeed, 8);
      b.vx = st.fx * sp; b.vz = st.fz * sp;
      if (st.t >= st.dur) { b.vx = b.vz = 0; st.locked = false; setState(st, 'recover', atk.recover ?? 0.8); }
      return;
    }
    case 'recover':
      b.vx = b.vz = 0; steer();
      if (st.t >= st.dur) { st.locked = false; setState(st, 'cooldown', cooldownDur(c, st)); }
      return;
    case 'cooldown':
      b.vx = b.vz = 0; steer();
      if (st.t >= st.dur) { st.state = 'approach'; st.t = 0; }
      return;
    case 'stun':
      b.vx = b.vz = 0;
      if (st.t >= st.dur) { st.locked = false; setState(st, 'cooldown', cooldownDur(c, st)); }
      return;
  }
}

export { setState };
