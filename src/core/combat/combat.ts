import type { BossDef, EnemyDef } from '../../data/schema';
import type { DamageSrc } from '../events';
import { newAI, numOf, setState, tickEnemy, trait, type EnemyAI } from '../enemies/ai';
import { bossAsEnemy, bossStrike, bossWall, newBrain, tickBoss, type BossBrain } from '../enemies/boss/boss';
import { BOSS_ATTACKS } from '../enemies/boss/registry';
import { chainBonus } from '../sim/chain';
import type { Game } from '../sim/game';
import type { AiSnap, Body, ProjectileSnap } from '../sim/types';
import { spawnDeathPuddle, tickHotZones } from '../sim/zones/hot_sauce';
import { frozenSlideBonus } from '../sim/zones/ice';
import { dominoDamage, hitDamage, shieldBlocks, slamDamage } from './damage';

export interface Projectile {
  id: number; x: number; z: number; vx: number; vz: number; r: number;
  dmg: number; def: string;
  puddle?: { radius: number; duration: number; slowPct: number };
  /** Boss ice block: damage dealt to its thrower when a hero bats it back. */
  ice?: { bossId: number; reflectDmg: number };
  deflected: boolean; shotId: number; chain: number; life: number;
}

const PROJ_R = 0.28;
const PROJ_LIFE = 6;

/** Team HP, enemy AI, damage rules, interrupts, wall-slam / domino, projectiles. Core only; the view reads snapshots and events. */
export class Combat {
  readonly ai = new Map<number, EnemyAI>();
  readonly brains = new Map<number, BossBrain>();
  readonly projectiles: Projectile[] = [];
  /** Multiplier on telegraph time (difficulty tiers later). */
  telegraphMul = 1;
  /** Enemy walk speed and damage to the team (difficulty tiers). */
  walkMul = 1;
  dmgMul = 1;
  over = false;
  /** Seconds since the last launch or wave start; past `bal.idle.after` the enemies press the attack (QA-1). */
  idleT = 0;
  private readonly iframes = new Map<number, number>();
  private readonly dead: { id: number; shotId: number }[] = [];
  private readonly dominoLast = new Map<number, number>();

  constructor(readonly g: Game) {
    const ev = g.events;
    ev.on('enemyHit', (e) => this.onEnemyHit(e));
    ev.on('wall', (e) => this.onWall(e));
    ev.on('enemyContact', (e) => this.onContact(e));
    ev.on('launch', () => { this.idleT = 0; });
    ev.on('waveStart', () => { this.idleT = 0; });
  }

  get bal() { return this.g.bal; }

  register(b: Body, def: EnemyDef): void { this.ai.set(b.id, newAI(b, def)); }
  registerBoss(b: Body, def: BossDef): void {
    const st = newAI(b, bossAsEnemy(def)); st.dur = 2.2;
    this.ai.set(b.id, st); this.brains.set(b.id, newBrain(def));
  }
  forget(id: number): void { this.ai.delete(id); this.brains.delete(id); }

  reset(): void {
    this.ai.clear(); this.brains.clear(); this.projectiles.length = 0; this.iframes.clear(); this.dead.length = 0; this.dominoLast.clear();
    this.over = false; this.idleT = 0;
  }

  /** True once the team has sat still long enough that enemies walk faster and wind up from further away. */
  get pressing(): boolean { return this.idleT >= this.bal.idle.after; }

  // ---------- per substep ----------

  update(dt: number): void {
    this.flushDead();
    this.idleT += dt;
    for (const [id, v] of this.iframes) { if (v - dt <= 0) this.iframes.delete(id); else this.iframes.set(id, v - dt); }
    if (this.over) {
      for (const b of this.g.world.bodies) if (b.kind !== 'hero') { b.driven = true; b.vx = 0; b.vz = 0; }
      return;
    }
    for (const b of this.g.world.bodies) {
      if (b.kind === 'hero') continue;
      const st = this.ai.get(b.id);
      if (!st) continue;
      const br = this.brains.get(b.id);
      if (br) tickBoss(this, b, st, br, dt); else tickEnemy(this, b, st, dt);
    }
    this.updateProjectiles(dt);
    tickHotZones(this, dt);
  }

  private flushDead(): void {
    if (this.dead.length === 0) return;
    for (const d of this.dead.splice(0)) {
      const b = this.g.body(d.id); const st = this.ai.get(d.id);
      if (!b || !st) continue;
      this.g.events.emit('kill', { shotId: d.shotId, enemyId: d.id, enemyDef: st.def.id, x: b.x, z: b.z, ...(b.elite ? { elite: true } : {}) });
      spawnDeathPuddle(this, b, st);
      this.g.removeBody(d.id);
      if (b.kind === 'boss') {
        // the boss falls: whatever it summoned goes with it
        for (const o of [...this.g.world.bodies]) {
          if (o.kind !== 'enemy') continue;
          this.g.events.emit('kill', { shotId: 0, enemyId: o.id, enemyDef: o.defId, x: o.x, z: o.z });
          this.g.removeBody(o.id);
        }
      }
    }
  }

  // ---------- team ----------

  /** Damage to the shared bar. Returns false when the hero is in i-frames or the run is over. */
  damageTeam(dmg: number, hero: Body, x: number, z: number): boolean {
    if (this.over || dmg <= 0 || this.iframes.has(hero.id)) return false;
    dmg = Math.max(1, Math.round(dmg * this.g.mods.damageTakenMul * this.dmgMul));
    const team = this.g.team;
    const soak = Math.min(team.shield, dmg);
    team.shield -= soak;
    team.hp = Math.max(0, team.hp - (dmg - soak));
    this.iframes.set(hero.id, this.bal.combat.heroIframes);
    this.g.events.emit('teamHit', { dmg, heroId: hero.defId, x, z });
    this.g.requestHitStop('teamHit');
    if (team.hp <= 0) {
      this.over = true;
      this.g.events.emit('teamDown', { revived: false });
    }
    return true;
  }

  /** End the run as lost (overdraft at 1 HP). */
  endRun(): void {
    if (this.over) return;
    this.over = true;
    this.g.events.emit('teamDown', { revived: false });
  }

  hasIframes(heroBodyId: number): boolean { return this.iframes.has(heroBodyId); }

  private push(b: Body, dx: number, dz: number, speed: number): void {
    const l = Math.hypot(dx, dz) || 1;
    b.vx += (dx / l) * speed; b.vz += (dz / l) * speed;
  }

  // ---------- enemy attacks ----------

  /** Called from the hero-enemy collision. Returns true when an attack, not a hero hit, consumed the contact. */
  enemyStrikes(hero: Body, enemy: Body, x: number, z: number): boolean {
    const st = this.ai.get(enemy.id);
    if (!st || st.done || hero.shotId !== 0) return false;
    const br = this.brains.get(enemy.id);
    if (br) return st.state === 'attack' ? bossStrike(this, br, hero, enemy, x, z) : false;
    if (st.state !== 'attack' || st.hitDone) return false;
    st.hitDone = true;
    this.damageTeam(numOf(st.def.attack.dmg, 5), hero, x, z);
    this.push(hero, hero.x - enemy.x, hero.z - enemy.z, 3);
    enemy.vx = 0; enemy.vz = 0;
    st.locked = false;
    setState(st, 'recover', st.def.attack.recover ?? 0.8);
    return true;
  }

  spit(b: Body, st: EnemyAI): void {
    const a = st.def.attack;
    const sp = numOf(a.projectileSpeed, 6);
    const pd = a.puddle as { radius: number; duration: number; slowPct: number } | undefined;
    this.projectiles.push({
      id: this.g.newId(), x: b.x + st.fx * (b.r + PROJ_R), z: b.z + st.fz * (b.r + PROJ_R),
      vx: st.fx * sp, vz: st.fz * sp, r: PROJ_R, dmg: numOf(a.dmg, 6), def: st.def.id,
      puddle: pd, deflected: false, shotId: 0, chain: 0, life: PROJ_LIFE,
    });
    this.g.events.emit('attack', { enemyId: b.id, enemyDef: st.def.id, kind: 'spit', x: b.x, z: b.z, r: b.r });
  }

  burst(b: Body, st: EnemyAI): void {
    const a = st.def.attack;
    const R = numOf(a.radius, 2);
    this.g.events.emit('attack', { enemyId: b.id, enemyDef: st.def.id, kind: 'burst', x: b.x, z: b.z, r: R });
    let hurt = false;
    for (const h of this.g.world.bodies) {
      if (h.kind !== 'hero' || Math.hypot(h.x - b.x, h.z - b.z) > R + h.r) continue;
      this.push(h, h.x - b.x, h.z - b.z, numOf(a.push, 8));
      if (!hurt) hurt = this.damageTeam(numOf(a.dmg, 5), h, h.x, h.z);
    }
  }

  /** Fuse ends (or the knocked enemy lands): blast hurts heroes and other enemies, then the enemy is gone. */
  explode(b: Body, st: EnemyAI): void {
    if (st.done) return;
    st.done = true;
    const a = st.def.attack;
    const R = numOf(a.radius, 1.8);
    this.g.events.emit('attack', { enemyId: b.id, enemyDef: st.def.id, kind: 'fuse', x: b.x, z: b.z, r: R });
    let hurt = false;
    for (const o of this.g.world.bodies) {
      if (o === b || Math.hypot(o.x - b.x, o.z - b.z) > R + o.r) continue;
      if (o.kind === 'hero') {
        this.push(o, o.x - b.x, o.z - b.z, 6);
        if (!hurt) hurt = this.damageTeam(numOf(a.dmg, 20), o, o.x, o.z);
      } else if (o.kind === 'enemy') {
        const os = this.ai.get(o.id);
        if (!os) continue;
        o.knock = this.bal.combat.knockTime;
        this.push(o, o.x - b.x, o.z - b.z, 7);
        os.knockShot = st.knockShot; os.knockChain = st.knockChain;
        this.hurt(o, os, numOf(a.enemyDmg, 30), st.knockShot, st.knockChain, 'blast', false, o.x, o.z);
      }
    }
    b.hp = 0;
    this.dead.push({ id: b.id, shotId: st.knockShot });
  }

  // ---------- damage to enemies ----------

  hurt(b: Body, st: EnemyAI, dmg: number, shotId: number, chain: number, src: DamageSrc, crit: boolean, x: number, z: number): void {
    if (st.done || dmg <= 0 || b.hp <= 0) return;
    const br = this.brains.get(b.id);
    if (br) for (const k of Object.values(BOSS_ATTACKS)) if (k.absorb) dmg = k.absorb(this, b, st, br, dmg, chain, src);
    if (dmg <= 0) return;
    b.hp -= dmg;
    this.g.events.emit('damage', { enemyId: b.id, enemyDef: st.def.id, dmg, x, z, crit, chain, src });
    if (b.hp <= 0) {
      b.hp = 0; st.done = true;
      this.dead.push({ id: b.id, shotId });
    }
  }

  private onEnemyHit(e: import('../events').GameEvents['enemyHit']): void {
    if (!e.shotId) return;
    const b = this.g.body(e.enemyId); const st = this.ai.get(e.enemyId);
    if (!b || !st || st.done) return;
    const bal = this.bal; const c = bal.combat;
    st.knockShot = e.shotId; st.knockChain = e.chain;
    const shieldDeg = numOf(trait(st.def, 'frontShieldDeg'), 0);
    if (shieldDeg > 0 && e.chain < bal.chain.breakShieldAt && !this.g.shieldBreak.has(e.shotId) && st.state !== 'stun'
      && shieldBlocks(st.fx, st.fz, -e.nx, -e.nz, shieldDeg)) {
      const k = numOf(trait(st.def, 'shieldKnockbackPct'), 100) / 100;
      b.vx *= k; b.vz *= k;
      this.g.events.emit('blocked', { enemyId: b.id, x: e.x, z: e.z });
      return;
    }
    const interrupt = st.state === 'windup' && e.impact >= c.interrupt.minImpact;
    let mul = 1;
    const brain = this.brains.get(e.enemyId);
    if (interrupt) mul *= c.critMul;
    if (brain && st.state === 'stun') mul *= 1 + brain.vulnPct / 100;
    if (st.state === 'recover') mul *= 1 + c.recoverVulnPct / 100;
    let crit = interrupt;
    for (const m of this.g.hitMods) {
      const r = m(e, st, { interrupt });
      if (!r) continue;
      if (r.mul) mul *= r.mul;
      if (r.crit && !crit) { crit = true; mul *= c.critMul; }
    }
    this.hurt(b, st, hitDamage(bal, e.impact, e.chain, mul), e.shotId, e.chain, 'hit', crit, e.x, e.z);
    if (interrupt && !st.done) {
      this.g.events.emit('interrupt', { shotId: e.shotId, enemyId: e.enemyId, enemyDef: e.enemyDef });
      this.g.requestHitStop('interrupt');
      if (st.def.attack.kind !== 'fuse') { st.locked = false; setState(st, 'stun', c.interrupt.stun + this.g.mods.stunAdd); }
    }
    const slow = numOf(trait(st.def, 'slowOnDirectHitPct'), 0);
    const hero = this.g.body(e.heroBodyId);
    if (slow > 0 && hero) {
      const sp = Math.hypot(e.hvx, e.hvz);
      if (sp > 0.1 && (e.hvx * e.nx + e.hvz * e.nz) / sp > 0.8) { hero.vx *= 1 - slow / 100; hero.vz *= 1 - slow / 100; }
    }
  }

  private onWall(e: import('../events').GameEvents['wall']): void {
    if (e.bodyKind === 'hero') return;
    const b = this.g.body(e.bodyId); const st = this.ai.get(e.bodyId);
    const brain = this.brains.get(e.bodyId);
    if (brain && st) { bossWall(st, brain, e.nx, e.nz); return; }
    const ws = this.bal.combat.wallSlam;
    if (!b || !st || st.done || b.knock <= 0 || e.speed < ws.minSpeed) return;
    const dmg = slamDamage(this.bal, e.speed, st.knockChain);
    this.hurt(b, st, dmg, st.knockShot, st.knockChain, 'slam', false, e.x, e.z);
    this.g.events.emit('wallSlam', { shotId: st.knockShot, enemyId: b.id, dmg, speed: e.speed });
  }

  private onContact(e: import('../events').GameEvents['enemyContact']): void {
    const dm = this.bal.combat.domino;
    if (e.relSpeed < dm.minSpeed) return;
    const a = this.g.body(e.aId); const b = this.g.body(e.bId);
    const sa = this.ai.get(e.aId); const sb = this.ai.get(e.bId);
    if (!a || !b || !sa || !sb || sa.done || sb.done) return;
    const ka = a.knock > 0; const kb = b.knock > 0;
    if (!ka && !kb) return;
    const key = Math.min(a.id, b.id) * 65536 + Math.max(a.id, b.id);
    const last = this.dominoLast.get(key);
    if (last !== undefined && this.g.t - last < 0.25) return;
    this.dominoLast.set(key, this.g.t);
    const src = ka ? sa : sb;
    const dmg = dominoDamage(this.bal, e.relSpeed, src.knockChain);
    for (const [body, st] of [[a, sa], [b, sb]] as const) {
      if (body.knock <= 0) { body.knock = this.bal.combat.knockTime; st.knockShot = src.knockShot; st.knockChain = src.knockChain; }
      this.hurt(body, st, dmg, src.knockShot, src.knockChain, 'domino', false, e.x, e.z);
    }
    frozenSlideBonus(this, a, sa, b, sb);
    this.g.events.emit('domino', { shotId: src.knockShot, aId: e.aId, bId: e.bId, dmg, speed: e.relSpeed });
  }

  // ---------- projectiles ----------

  private puddleAt(p: Projectile, x: number, z: number): void {
    if (!p.puddle || p.deflected) return;
    const slow = p.puddle.slowPct / 100;
    this.g.addZone({ kind: 'goo', x, z, r: p.puddle.radius, speedMul: 1 - slow, frictionMul: 1 + slow * 2, life: p.puddle.duration });
  }

  private updateProjectiles(dt: number): void {
    const w = this.g.world;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.x += p.vx * dt; p.z += p.vz * dt; p.life -= dt;
      let gone = p.life <= 0;
      if (!gone && (Math.abs(p.x) + p.r > w.w / 2 || Math.abs(p.z) + p.r > w.d / 2)) {
        this.puddleAt(p, Math.max(-w.w / 2 + 0.3, Math.min(w.w / 2 - 0.3, p.x)), Math.max(-w.d / 2 + 0.3, Math.min(w.d / 2 - 0.3, p.z)));
        gone = true;
      }
      if (!gone) for (const bp of w.bumpers) {
        if (Math.hypot(p.x - bp.x, p.z - bp.z) < p.r + bp.r) { this.puddleAt(p, p.x, p.z); gone = true; break; }
      }
      if (!gone) for (const o of w.bodies) {
        if (Math.hypot(p.x - o.x, p.z - o.z) >= p.r + o.r) continue;
        if (!p.deflected && o.kind === 'hero') {
          const sp = Math.hypot(o.vx, o.vz);
          if (sp >= 3) {
            const sh = o.shotId ? this.g.shots.get(o.shotId) : undefined;
            const out = Math.max(9, sp * 1.1);
            p.vx = (o.vx / sp) * out; p.vz = (o.vz / sp) * out;
            p.deflected = true; p.shotId = sh?.id ?? 0; p.chain = sh?.chain ?? 0; p.life = PROJ_LIFE;
            this.g.events.emit('deflect', { projectileId: p.id, heroId: o.defId, x: p.x, z: p.z });
          } else {
            this.damageTeam(p.dmg, o, p.x, p.z);
            this.push(o, p.vx, p.vz, 2.5);
            this.puddleAt(p, o.x, o.z);
            gone = true;
          }
          break;
        }
        if (p.deflected && o.kind !== 'hero') {
          const st = this.ai.get(o.id);
          if (!st || st.done) continue;
          if (p.ice && p.ice.bossId !== o.id) continue;
          this.hurt(o, st, p.ice ? p.ice.reflectDmg : Math.round(p.dmg * 3 * (1 + chainBonus(this.bal.chain, p.chain))), p.shotId, p.chain, p.ice ? 'ice_block' : 'deflect', false, p.x, p.z);
          gone = true; break;
        }
      }
      if (gone) this.projectiles.splice(i, 1);
    }
  }

  // ---------- snapshots ----------

  aiSnap(b: Body): AiSnap | undefined {
    const st = this.ai.get(b.id);
    if (!st) return undefined;
    const br = this.brains.get(b.id);
    if (br) {
      const k = br.cur?.kind;
      return {
        state: st.state, p: st.state === 'windup' ? Math.min(1, st.t / st.dur) : 0, fx: st.fx, fz: st.fz,
        lane: k === 'roll' ? 9 : 0, ring: k === 'roll' ? b.r * 1.15 : k === 'spin_pull_blast' ? numOf(br.cur?.pullRadius, 5) : b.r * 1.5, hpMax: st.hpMax,
        kind: k === 'roll' ? 'roll' : k === 'spit_puddles' ? 'puddles' : k === 'summon' ? 'summon' : k === 'fire_lanes' ? 'lanes' : k === 'spin_pull_blast' ? 'blast' : 'dash', shield: 0, phase: br.phase + 1,
      };
    }
    const a = st.def.attack;
    const lane = a.kind === 'dash' ? numOf(a.dashSpeed, 8) * numOf(a.dashTime, 0.3) + b.r
      : a.kind === 'spit' ? st.def.range : 0;
    const ring = a.kind === 'burst' || a.kind === 'fuse' ? numOf(a.radius, 2) : b.r * 1.6;
    return {
      state: st.state, p: st.state === 'windup' ? Math.min(1, st.t / st.dur) : 0, fx: st.fx, fz: st.fz,
      lane, ring, hpMax: st.hpMax, kind: a.kind, shield: numOf(trait(st.def, 'frontShieldDeg'), 0), phase: 0,
    };
  }

  projectileSnaps(): ProjectileSnap[] {
    return this.projectiles.map((p) => ({ id: p.id, x: p.x, z: p.z, r: p.r, def: p.def, deflected: p.deflected, ...(p.ice ? { ice: true } : {}) }));
  }
}
