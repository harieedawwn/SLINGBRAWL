import type { Combat } from '../combat/combat';
import { hitDamage } from '../combat/damage';
import type { GameEvents } from '../events';
import type { Game } from '../sim/game';
import type { Body } from '../sim/types';
import { SKILL_EFFECTS } from './registry';
import type { Arm, At, Params } from './types';

interface Status { frozen: number; slow: number; slowPct: number }
interface Bomb { t: number; x: number; z: number; r: number; dmg: number; shotId: number; chain: number; heroBodyId: number }
interface SlowZone { zoneId: number; pct: number }

/** Runs hero skills: fires launch skills on launch and bump skills on being struck, owns enemy statuses, armed handlers and timers. */
export class Skills {
  readonly arms: Arm[] = [];
  readonly bombs: Bomb[] = [];
  /** Hero body ids that ignore slowing floor zones (mud, goo). */
  readonly immune = new Set<number>();
  private readonly status = new Map<number, Status>();
  private readonly slowZones: SlowZone[] = [];

  constructor(readonly g: Game) {
    const ev = g.events;
    ev.on('launch', (e) => this.onLaunch(e));
    ev.on('allyBump', (e) => this.onBump(e));
    ev.on('enemyHit', (e) => { for (const a of [...this.arms]) if (!a.dead) a.onEnemyHit?.(e); });
    ev.on('wall', (e) => { for (const a of [...this.arms]) if (!a.dead) a.onWall?.(e); });
    // Passive skills (launch slot, no trigger): applied once at construction.
    for (const b of g.world.bodies) {
      if (b.kind !== 'hero') continue;
      const def = g.data.heroes.find((d) => d.id === b.defId);
      if (def?.launch.effect === 'immune_slow') this.immune.add(b.id);
    }
  }

  get combat(): Combat | undefined { return this.g.combat; }
  get bal() { return this.g.bal; }

  reset(): void {
    this.arms.length = 0; this.bombs.length = 0; this.status.clear(); this.slowZones.length = 0;
  }

  // ---------- firing ----------

  private run(slot: 'launch' | 'bump', hero: Body, at: At): void {
    const def = this.g.data.heroes.find((d) => d.id === hero.defId);
    if (!def) return;
    const sk = def[slot];
    const fn = SKILL_EFFECTS[sk.effect];
    if (fn) fn(this, hero, sk.params, at);
  }

  /** Fire a hero's skill by hand (tests, tools). */
  fire(slot: 'launch' | 'bump', hero: Body, at: At = { x: hero.x, z: hero.z }): void { this.run(slot, hero, at); }

  private onLaunch(e: GameEvents['launch']): void {
    const hero = this.g.body(e.bodyId);
    if (!hero) return;
    // A fresh launch replaces whatever the hero had armed.
    for (const a of this.arms) if (a.heroBodyId === hero.id && a.inShot) a.dead = true;
    this.run('launch', hero, { x: e.x, z: e.z });
  }

  private onBump(e: GameEvents['allyBump']): void {
    const struck = this.g.body(e.struckId);
    const striker = this.g.body(e.strikerId);
    if (!struck) return;
    this.run('bump', struck, { x: e.x, z: e.z, ...(striker ? { other: striker } : {}) });
  }

  // ---------- API for effect files ----------

  arm(hero: Body, a: Partial<Arm>): Arm {
    const arm: Arm = { heroBodyId: hero.id, until: Infinity, inShot: true, dead: false, ...a };
    this.arms.push(arm);
    return arm;
  }

  announce(effect: string, slot: 'launch' | 'bump', hero: Body, x: number, z: number, r: number, extra: { x2?: number; z2?: number; dur?: number } = {}): void {
    this.g.events.emit('skill', { effect, slot, heroId: hero.defId, bodyId: hero.id, shotId: hero.shotId, x, z, r, ...extra });
  }

  /** Living enemies (and bosses) whose body is within `r` of the point. */
  enemiesNear(x: number, z: number, r: number): Body[] {
    return this.g.world.bodies.filter((b) => b.kind !== 'hero' && b.hp > 0 && Math.hypot(b.x - x, b.z - z) <= r + b.r);
  }

  heroesOf(): Body[] { return this.g.world.bodies.filter((b) => b.kind === 'hero'); }

  /** Skill damage to an enemy. Needs combat; does nothing without it. */
  hurt(b: Body, dmg: number, src: 'blast' | 'skill', shotId: number, chain: number, crit = false): void {
    const c = this.combat;
    const st = c?.ai.get(b.id);
    if (!c || !st || st.done) return;
    c.hurt(b, st, dmg, shotId, chain, src, crit, b.x, b.z);
  }

  /** Same number a direct hit would have done, so "x2" skills scale with speed and chain. */
  hitDamage(impact: number, chain: number): number { return hitDamage(this.bal, impact, chain); }

  push(b: Body, dx: number, dz: number, speed: number, knock = true): void {
    const l = Math.hypot(dx, dz) || 1;
    b.vx += (dx / l) * speed; b.vz += (dz / l) * speed;
    if (knock && b.kind !== 'hero') b.knock = Math.max(b.knock, this.bal.combat.knockTime);
  }

  shotOf(b: Body) { return b.shotId ? this.g.shots.get(b.shotId) : undefined; }

  // ---------- statuses ----------

  private st(id: number): Status {
    let s = this.status.get(id);
    if (!s) { s = { frozen: 0, slow: 0, slowPct: 0 }; this.status.set(id, s); }
    return s;
  }

  freeze(b: Body, seconds: number): void {
    if (b.kind === 'hero') return;
    this.st(b.id).frozen = Math.max(this.st(b.id).frozen, seconds);
    this.g.events.emit('status', { enemyId: b.id, kind: 'frozen', seconds, x: b.x, z: b.z });
  }

  slow(b: Body, pct: number, seconds: number, quiet = false): void {
    if (b.kind === 'hero') return;
    const s = this.st(b.id);
    if (s.slow <= 0 && !quiet) this.g.events.emit('status', { enemyId: b.id, kind: 'slowed', seconds, x: b.x, z: b.z });
    s.slow = Math.max(s.slow, seconds); s.slowPct = Math.max(s.slowPct, pct);
  }

  isFrozen(id: number): boolean { return (this.status.get(id)?.frozen ?? 0) > 0; }
  isSlowed(id: number): boolean { return (this.status.get(id)?.slow ?? 0) > 0; }
  /** Walk-speed multiplier from slows (AI reads this). */
  walkMul(id: number): number {
    const s = this.status.get(id);
    return s && s.slow > 0 ? 1 - s.slowPct / 100 : 1;
  }

  /** A floor zone that slows enemies standing in it (frost trail). */
  addSlowZone(x: number, z: number, r: number, pct: number, seconds: number, kind = 'frost'): void {
    const zone = this.g.addZone({ kind, x, z, r, speedMul: 1 - pct / 100, frictionMul: 1, life: seconds });
    this.slowZones.push({ zoneId: zone.id, pct });
  }

  addBomb(b: Omit<Bomb, 't'> & { delay: number }): void {
    this.bombs.push({ t: b.delay, x: b.x, z: b.z, r: b.r, dmg: b.dmg, shotId: b.shotId, chain: b.chain, heroBodyId: b.heroBodyId });
  }

  addShield(n: number): void { this.g.team.shield = Math.min(this.g.team.max, this.g.team.shield + n); }

  // ---------- per substep ----------

  update(dt: number): void {
    const g = this.g;
    for (let i = this.arms.length - 1; i >= 0; i--) {
      const a = this.arms[i] as Arm;
      const hero = g.body(a.heroBodyId);
      if (a.dead || !hero || g.t >= a.until || (a.inShot && hero.shotId === 0)) { this.arms.splice(i, 1); continue; }
      a.tick?.(dt);
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bm = this.bombs[i]!;
      bm.t -= dt;
      if (bm.t > 0) continue;
      this.bombs.splice(i, 1);
      g.events.emit('skill', { effect: 'delayed_bomb_boom', slot: 'bump', heroId: '', bodyId: bm.heroBodyId, shotId: bm.shotId, x: bm.x, z: bm.z, r: bm.r });
      for (const e of this.enemiesNear(bm.x, bm.z, bm.r)) {
        this.hurt(e, bm.dmg, 'blast', bm.shotId, bm.chain);
        this.push(e, e.x - bm.x, e.z - bm.z, 5);
      }
    }
    // slow zones: enemies inside get slowed for a moment; expired zones drop out
    for (let i = this.slowZones.length - 1; i >= 0; i--) {
      const sz = this.slowZones[i]!;
      const z = g.world.zones.find((q) => q.id === sz.zoneId);
      if (!z) { this.slowZones.splice(i, 1); continue; }
      for (const e of this.enemiesNear(z.x, z.z, z.r)) this.slow(e, sz.pct, 0.25);
    }
    for (const [id, s] of this.status) {
      if (s.frozen > 0) s.frozen = Math.max(0, s.frozen - dt);
      if (s.slow > 0) { s.slow = Math.max(0, s.slow - dt); if (s.slow === 0) s.slowPct = 0; }
      if (s.frozen === 0 && s.slow === 0) this.status.delete(id);
      else if (!g.body(id)) this.status.delete(id);
    }
  }
}

export type { Params };
