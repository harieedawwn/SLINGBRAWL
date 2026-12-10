import type { BossDef, EnemyDef } from '../../../data/schema';
import type { Combat } from '../../combat/combat';
import type { Body } from '../../sim/types';
import { numOf, setState, type EnemyAI } from '../ai';
import './chao_gang';
import './nguoi_tuyet';
import { BOSS_ATTACKS } from './registry';

type BossAttack = BossDef['phases'][number]['attacks'][number];

/** Boss-only state next to the shared EnemyAI record (which keeps hp, knock attribution and the state name). */
export interface BossBrain {
  def: BossDef;
  phase: number;
  next: number;
  cur: BossAttack | null;
  targets: { x: number; z: number }[];
  bounces: number;
  /** Seconds until a rolling boss can hurt again (one hit per pass, not one per substep). */
  strikeCd: number;
  /** Damage bonus (percent) while the boss is stunned after a roll or an interrupt. */
  vulnPct: number;
  /** Scratch space for attacks that live in their own file (lanes, spin). */
  mem: Record<string, unknown>;
}

/** The synthetic enemy record: lets hp, kills, hits and snapshots reuse the enemy machinery. */
export function bossAsEnemy(d: BossDef): EnemyDef {
  return {
    id: d.id, name: d.name, from: d.biome, hp: d.hp, radius: d.radius, mass: d.mass, walk: d.walk, range: 0,
    model: d.model, attack: { kind: 'dash', telegraph: 1 },
  };
}

export function newBrain(def: BossDef): BossBrain {
  const roll = def.phases.flatMap((p) => p.attacks).find((a) => a.kind === 'roll');
  return { def, phase: 0, next: 0, cur: null, targets: [], bounces: 0, strikeCd: 0, vulnPct: numOf(roll?.vulnerablePct, 50), mem: {} };
}

export function phaseAt(def: BossDef, hpPct: number): number {
  for (let i = 0; i < def.phases.length; i++) if (hpPct > def.phases[i]!.untilHpPct) return i;
  return def.phases.length - 1;
}

function heroes(c: Combat): Body[] { return c.g.world.bodies.filter((b) => b.kind === 'hero'); }

function nearest(c: Combat, b: Body): Body | undefined {
  let best: Body | undefined; let bd = Infinity;
  for (const o of heroes(c)) { const d = (o.x - b.x) ** 2 + (o.z - b.z) ** 2; if (d < bd) { bd = d; best = o; } }
  return best;
}

const cd = (a: BossAttack | null): number => numOf(a?.cooldown, 3);

/** Where the boss telegraphs: puddle spots (on or near the heroes) or the summon ring. */
function pickTargets(c: Combat, b: Body, a: BossAttack, br: BossBrain): { x: number; z: number }[] {
  const w = c.g.world;
  const out: { x: number; z: number }[] = [];
  const impl = BOSS_ATTACKS[a.kind];
  if (impl?.pick) return impl.pick(c, b, a, br);
  if (a.kind === 'spit_puddles') {
    const hs = heroes(c); const n = Math.max(1, numOf(a.count, 2));
    const r = numOf((a.puddle as { radius?: number } | undefined)?.radius, 1.3);
    for (let i = 0; i < n; i++) {
      const h = hs[i % Math.max(1, hs.length)];
      const x = (h?.x ?? 0) + c.g.rng.range(-0.9, 0.9); const z = (h?.z ?? 0) + c.g.rng.range(-0.9, 0.9);
      out.push({ x: Math.max(-w.w / 2 + r, Math.min(w.w / 2 - r, x)), z: Math.max(-w.d / 2 + r, Math.min(w.d / 2 - r, z)) });
    }
  } else if (a.kind === 'summon') {
    const n = Math.max(1, numOf(a.count, 2));
    for (let i = 0; i < n; i++) {
      const ang = Math.PI * (0.6 + 0.8 * (i + 0.5) / n) + (b.x > 0 ? 0 : Math.PI);
      out.push({ x: Math.max(-w.w / 2 + 0.8, Math.min(w.w / 2 - 0.8, b.x + Math.cos(ang) * (b.r + 0.9))), z: Math.max(-w.d / 2 + 0.8, Math.min(w.d / 2 - 0.8, b.z + Math.sin(ang) * (b.r + 0.9))) });
    }
  }
  return out;
}

function startAttack(c: Combat, b: Body, st: EnemyAI, br: BossBrain): void {
  const list = br.def.phases[br.phase]!.attacks;
  const a = list[br.next++ % list.length]!;
  br.cur = a; br.targets = pickTargets(c, b, a, br); br.bounces = 0;
  setState(st, 'windup', numOf(a.telegraph, 1) * c.telegraphMul);
  st.locked = false; st.hitDone = false;
  b.vx = b.vz = 0;
  c.g.events.emit('windupStart', { enemyId: b.id, enemyDef: br.def.id });
  c.g.events.emit('bossTelegraph', { enemyId: b.id, kind: a.kind, points: br.targets.map((p) => ({ ...p })), r: BOSS_ATTACKS[a.kind]?.ring?.(a, b) ?? (a.kind === 'spit_puddles' ? numOf((a.puddle as { radius?: number } | undefined)?.radius, 1.3) : b.r * 1.5), dur: st.dur, lanes: BOSS_ATTACKS[a.kind]?.lanes?.(br) });
}

function fire(c: Combat, b: Body, st: EnemyAI, br: BossBrain): void {
  const a = br.cur!; const g = c.g;
  const impl = BOSS_ATTACKS[a.kind];
  if (impl?.fire) { impl.fire(c, b, st, br); return; }
  if (a.kind === 'spit_puddles') {
    const p = (a.puddle ?? {}) as { radius?: number; duration?: number; slowPct?: number };
    const slow = numOf(p.slowPct, 50) / 100;
    for (const t of br.targets) g.addZone({ kind: 'goo', x: t.x, z: t.z, r: numOf(p.radius, 1.3), speedMul: 1 - slow, frictionMul: 1 + slow * 2, life: numOf(p.duration, 5) });
    g.events.emit('attack', { enemyId: b.id, enemyDef: br.def.id, kind: 'puddles', x: b.x, z: b.z, r: b.r });
    setState(st, 'recover', 0.8);
  } else if (a.kind === 'summon') {
    const id = String(a.enemy ?? '');
    let alive = 0; for (const o of g.world.bodies) if (o.kind === 'enemy') alive++;
    for (const t of br.targets) {
      if (alive >= g.bal.run.maxEnemiesOnCourt - 1 || !g.data.enemies.some((e) => e.id === id)) break;
      g.addEnemy(id, t.x, t.z, 1); alive++;
    }
    g.events.emit('attack', { enemyId: b.id, enemyDef: br.def.id, kind: 'summon', x: b.x, z: b.z, r: b.r });
    setState(st, 'recover', 0.8);
  } else if (a.kind === 'roll') {
    setState(st, 'attack', 4);
    g.events.emit('attack', { enemyId: b.id, enemyDef: br.def.id, kind: 'roll', x: b.x, z: b.z, r: b.r });
  } else setState(st, 'recover', 0.8);
}

/** One substep of boss AI. Heavy: knock-back never cancels a wind-up, only a hero interrupt does (handled in Combat). */
export function tickBoss(c: Combat, b: Body, st: EnemyAI, br: BossBrain, dt: number): void {
  if (st.done) return;
  st.t += dt;
  br.strikeCd = Math.max(0, br.strikeCd - dt);
  for (const k of Object.values(BOSS_ATTACKS)) k.tick?.(c, br, dt);
  const hpPct = (b.hp / Math.max(1, st.hpMax)) * 100;
  const ph = phaseAt(br.def, hpPct);
  if (ph !== br.phase) {
    br.phase = ph; br.next = 0; br.cur = null; st.locked = false;
    b.vx = b.vz = 0;
    setState(st, 'recover', 1.4);
    c.g.events.emit('bossPhase', { enemyId: b.id, enemyDef: br.def.id, phase: ph + 1 });
    return;
  }
  const rolling = st.state === 'attack';
  if ((b.knock > 0 || c.g.skills.isFrozen(b.id)) && !rolling) { b.driven = false; return; }
  b.driven = true;
  const hero = nearest(c, b);
  const aim = (): void => {
    if (!hero || st.locked) return;
    const dx = hero.x - b.x; const dz = hero.z - b.z; const d = Math.hypot(dx, dz);
    if (d > 1e-6) { st.fx = dx / d; st.fz = dz / d; }
  };
  switch (st.state) {
    case 'approach': case 'cooldown': {
      aim();
      if (st.t >= st.dur) { startAttack(c, b, st, br); return; }
      const w = br.def.walk * c.walkMul * c.g.skills.walkMul(b.id);
      if (hero && Math.hypot(hero.x - b.x, hero.z - b.z) > b.r + 2.5) { b.vx = st.fx * w; b.vz = st.fz * w; } else { b.vx = b.vz = 0; }
      return;
    }
    case 'windup': {
      b.vx = b.vz = 0; aim();
      if (st.t >= st.dur * 0.8) st.locked = true;
      if (st.t >= st.dur) { st.locked = true; fire(c, b, st, br); }
      return;
    }
    case 'attack': {
      const run = br.cur ? BOSS_ATTACKS[br.cur.kind]?.run : undefined;
      if (run) { run(c, b, st, br, dt); return; }
      const sp = numOf(br.cur?.speed, 14);
      b.vx = st.fx * sp; b.vz = st.fz * sp;
      if (br.bounces >= numOf(br.cur?.bounces, 2) || st.t >= st.dur) {
        b.vx = b.vz = 0; st.locked = false;
        setState(st, 'stun', numOf(br.cur?.stunAfter, 1.5));
      }
      return;
    }
    case 'recover':
      b.vx = b.vz = 0;
      if (st.t >= st.dur) { st.locked = false; setState(st, 'cooldown', cd(br.cur)); }
      return;
    case 'stun':
      b.vx = b.vz = 0;
      if (st.t >= st.dur) { st.locked = false; setState(st, 'cooldown', cd(br.cur)); }
      return;
  }
}

/** A wall bounce while rolling: mirror the lane about the wall normal and count it. */
export function bossWall(st: EnemyAI, br: BossBrain, nx: number, nz: number): void {
  if (st.state !== 'attack') return;
  const d = st.fx * nx + st.fz * nz;
  st.fx -= 2 * d * nx; st.fz -= 2 * d * nz;
  br.bounces++;
}

/** Rolling boss touches a hero that is not mid-shot: hurt once per pass and shove them out of the lane. */
export function bossStrike(c: Combat, br: BossBrain, hero: Body, boss: Body, x: number, z: number): boolean {
  if (br.cur?.kind !== 'roll') return false;
  if (br.strikeCd > 0) return true;
  br.strikeCd = 0.7;
  c.damageTeam(numOf(br.cur?.dmg, 18), hero, x, z);
  const dx = hero.x - boss.x; const dz = hero.z - boss.z; const l = Math.hypot(dx, dz) || 1;
  hero.vx += (dx / l) * 6; hero.vz += (dz / l) * 6;
  return true;
}
