import type { BossDef, EnemyDef, GameData } from '../../data/schema';
import { Combat } from '../combat/combat';
import { Skills } from '../heroes/skills';
import { SandboxWaves } from '../enemies/waves';
import { newMods, type HitMod } from '../relics/mods';
import { Run } from '../run/run';
import { EventBus, type HitStopKind } from '../events';
import { hashSnapshot } from './hash';
import { Rng } from './rng';
import { TimeState } from './time';
import type { Body, Shot, Snapshot, World, Zone } from './types';
import { createWorld, heroStart, makeEnemyBody, makeHeroBody } from './world';

export interface GameOptions {
  /** Biome id; defaults to the first biome of the run. */
  biome?: string;
  /** Hero ids (up to 3); defaults to the first 3 starters. */
  squad?: string[];
  /** Turn on enemy AI, damage and team HP. Off keeps enemies passive (physics tests). */
  combat?: boolean;
  /** Spawn endless sandbox waves (needs combat). */
  waves?: boolean;
  /** Real run loop: staged waves, draft, rest stop, relics (needs combat). */
  run?: boolean;
}

const MAX_SUBSTEPS_PER_STEP = 64;
const MAX_REAL_DT = 0.1;

export class Game {
  readonly events = new EventBus();
  readonly world: World;
  readonly rng: Rng;
  readonly time: TimeState;
  readonly shots = new Map<number, Shot>();

  tick = 0;
  /** Game time in seconds. */
  t = 0;
  /** Shots left this wave. */
  charges: number;
  /** Overdraft shots taken this wave (HP cost grows with it). */
  overdraftN = 0;
  selected: string;
  paused = false;

  readonly bal: GameData['balance'];
  readonly combat: Combat | undefined;
  readonly waves: SandboxWaves | undefined;
  /** Run loop (waves, draft, relics); undefined in sandbox and physics tests. */
  readonly run: Run | undefined;
  /** Stat modifiers written by relics. */
  readonly mods = newMods();
  /** Direct-hit adjusters registered by relics and the run. */
  hitMods: HitMod[] = [];
  /** Shots whose heroes break enemy shields (giant marble). */
  readonly shieldBreak = new Set<number>();
  /** Hero skills, statuses and their timers. */
  readonly skills: Skills;
  /** Shared squad HP bar; `shield` soaks damage first. */
  readonly team = { hp: 0, max: 0, shield: 0 };
  /** The one-time revive of a relic was spent this run (cleared by reset). */
  reviveUsed = false;
  readonly squadIds: string[];
  readonly seed: number;
  private biomeNow: string;
  private readonly h: number;
  private acc = 0;
  private idSeq = 0;
  private shotSeq = 0;
  private readonly pairLast = new Map<number, number>();

  constructor(readonly data: GameData, seed: number, opts: GameOptions = {}) {
    this.bal = data.balance;
    this.seed = seed;
    this.h = 1 / this.bal.physics.substepHz;
    this.rng = new Rng(seed);
    this.time = new TimeState(this.bal.time);
    const biomeId = opts.biome ?? this.bal.run.biomes[0];
    const biome = data.biomes.find((b) => b.id === biomeId);
    if (!biome) throw new Error(`createGame: không có biome "${biomeId}"`);
    this.biomeNow = biomeId;
    this.world = createWorld(biome, this.rng, () => ++this.idSeq);
    const squadIds = opts.squad ?? data.heroes.filter((x) => x.starter).slice(0, 3).map((x) => x.id);
    squadIds.forEach((id, i) => {
      const def = data.heroes.find((x) => x.id === id);
      if (!def) throw new Error(`createGame: không có nhân vật "${id}"`);
      const p = heroStart(i, squadIds.length);
      this.world.bodies.push(makeHeroBody(++this.idSeq, def, data, p.x, p.z));
    });
    this.selected = squadIds[0] ?? '';
    this.charges = this.bal.shots.sandbox;
    this.squadIds = squadIds;
    for (const b of this.world.bodies) if (b.kind === 'hero') this.team.max += b.hp;
    this.team.hp = this.team.max;
    if (opts.combat) this.combat = new Combat(this);
    if (opts.combat && opts.waves) this.waves = new SandboxWaves(this, biomeId);
    this.skills = new Skills(this);
    this.wireRefunds();
    if (opts.combat && opts.run) this.run = new Run(this, biomeId);
  }

  // ---------- commands ----------

  /** Slingshot a hero. `power` is 0..1 (pull length mapped by the view). Returns false if refused. */
  launch(heroId: string, dirX: number, dirZ: number, power: number): boolean {
    if (this.paused || this.combat?.over) return false;
    if (this.charges < 1 && !this.combat) return false;
    if (this.run && this.run.phase !== 'fight') return false;
    const b = this.heroBody(heroId);
    if (!b || b.shotId !== 0) return false;
    const len = Math.sqrt(dirX * dirX + dirZ * dirZ);
    if (!(len > 1e-6) || !Number.isFinite(power)) return false;
    const a = this.bal.aim;
    const pw = Math.max(0, Math.min(1, power));
    const speed = Math.min(this.bal.physics.maxSpeed, (a.launchMin + (a.launchMax - a.launchMin) * pw) * b.speed);
    const ux = dirX / len;
    const uz = dirZ / len;
    b.vx = ux * speed;
    b.vz = uz * speed;
    const shot: Shot = {
      id: ++this.shotSeq, owner: b.id, members: new Set([b.id]),
      chain: 1, t: 0, bounces: 0, overtime: false, paid: new Set(), refunds: 0, kills: 0,
    };
    this.shots.set(shot.id, shot);
    b.shotId = shot.id;
    const over = this.charges < 1;
    if (!over) this.charges -= 1;
    this.events.emit('launch', { shotId: shot.id, heroId, bodyId: b.id, x: b.x, z: b.z, dirX: ux, dirZ: uz, speed });
    this.events.emit('charge', { charges: this.charges, reason: 'launch' });
    if (over) this.payOverdraft();
    return true;
  }

  /** Biome id of the court that is loaded now (changes when a run walks on to the next biome). */
  get biomeId(): string { return this.biomeNow; }

  /**
   * Swap the court for another biome (walls, bumpers, floor zones, friction) and keep everything else: team HP, heroes,
   * relics, run state. Enemies, projectiles and shots are cleared and the heroes go back to their start spots.
   */
  loadBiome(id: string): void {
    const biome = this.data.biomes.find((b) => b.id === id);
    if (!biome) throw new Error(`loadBiome: không có biome "${id}"`);
    this.biomeNow = id;
    const fresh = createWorld(biome, this.rng, () => ++this.idSeq);
    const w = this.world;
    w.w = fresh.w; w.d = fresh.d; w.friction = fresh.friction; w.bumpers = fresh.bumpers; w.zones = fresh.zones;
    w.bodies = w.bodies.filter((b) => b.kind === 'hero');
    this.shots.clear(); this.pairLast.clear();
    let n = 0;
    for (const b of w.bodies) {
      const p = heroStart(n++, this.squadIds.length);
      b.x = p.x; b.z = p.z; b.vx = 0; b.vz = 0; b.shotId = 0; b.knock = 0;
    }
    this.combat?.reset();
  }

  /** Start over in place: heroes back home, enemies and projectiles gone, bar full. */
  reset(): void {
    this.world.bodies = this.world.bodies.filter((b) => b.kind === 'hero');
    this.world.zones = this.world.zones.filter((z) => z.life === Infinity);
    this.shots.clear(); this.pairLast.clear(); this.acc = 0;
    let n = 0;
    for (const b of this.world.bodies) {
      const p = heroStart(n++, this.squadIds.length);
      b.x = p.x; b.z = p.z; b.vx = 0; b.vz = 0; b.shotId = 0; b.knock = 0;
    }
    this.charges = this.bal.shots.sandbox; this.overdraftN = 0;
    this.team.hp = this.team.max; this.team.shield = 0; this.reviveUsed = false;
    this.combat?.reset(); this.waves?.reset(); this.skills.reset(); this.run?.restart();
    this.time.hitStop = 0;
  }

  /** Swap the squad (menu only): new hero bodies at the start spots, team bar rebuilt and full. Call `reset()` after. */
  setSquad(ids: string[]): void {
    const defs = ids.map((id) => this.data.heroes.find((x) => x.id === id)).filter((d): d is NonNullable<typeof d> => !!d);
    if (defs.length === 0) return;
    this.world.bodies = this.world.bodies.filter((b) => b.kind !== 'hero');
    this.squadIds.length = 0;
    defs.forEach((def, i) => {
      const p = heroStart(i, defs.length);
      this.world.bodies.push(makeHeroBody(++this.idSeq, def, this.data, p.x, p.z));
      this.squadIds.push(def.id);
    });
    this.selected = defs[0]!.id;
    this.team.max = 0;
    for (const b of this.world.bodies) if (b.kind === 'hero') this.team.max += b.hp;
    this.team.hp = this.team.max; this.team.shield = 0;
  }

  /** Apply relic mass changes to the hero bodies. */
  applyHeroMods(): void {
    for (const b of this.world.bodies) {
      if (b.kind !== 'hero') continue;
      const def = this.data.heroes.find((d) => d.id === b.defId);
      if (def) b.mass = def.stats.mass * this.bal.physics.heroMass * this.mods.heroMassMul;
    }
  }

  select(heroId: string): void {
    if (this.heroBody(heroId)) this.selected = heroId;
  }

  /** The view calls this while a valid aim is held; it drives slow-mo. */
  setAiming(on: boolean): void { this.time.setAiming(on); }

  pause(on: boolean): void { this.paused = on; }

  // ---------- helpers for other core modules ----------

  heroBody(heroId: string): Body | undefined {
    return this.world.bodies.find((b) => b.kind === 'hero' && b.defId === heroId);
  }

  body(id: number): Body | undefined { return this.world.bodies.find((b) => b.id === id); }

  newId(): number { return ++this.idSeq; }

  addEnemy(defId: string, x: number, z: number, hpMul = 1, elite = false): Body {
    const e: EnemyDef | undefined = this.data.enemies.find((d) => d.id === defId);
    if (e) {
      const b = makeEnemyBody(++this.idSeq, e, 'enemy', x, z);
      b.hp = Math.round(b.hp * hpMul);
      if (elite) { const c = this.bal.chaos; b.elite = true; b.hp = Math.round(b.hp * (1 + c.eliteHpPct / 100)); b.r *= 1 + c.eliteSizePct / 100; }
      this.world.bodies.push(b);
      this.combat?.register(b, e);
      return b;
    }
    const boss: BossDef | undefined = this.data.bosses.find((d) => d.id === defId);
    if (!boss) throw new Error(`addEnemy: không có quái "${defId}"`);
    const b = makeEnemyBody(++this.idSeq, boss, 'boss', x, z);
    this.world.bodies.push(b);
    this.combat?.registerBoss(b, boss);
    return b;
  }

  /** A temporary copy of a hero flying the mirrored heading of `src` (z flipped), inside the same shot. Relics remove it. */
  spawnGhost(src: Body, shotId: number): number {
    const shot = this.shots.get(shotId);
    const b: Body = { ...src, id: ++this.idSeq, vz: -src.vz, shotId: shot ? shotId : 0 };
    this.world.bodies.push(b);
    shot?.members.add(b.id);
    return b.id;
  }

  removeBody(id: number): void {
    for (const sh of this.shots.values()) sh.members.delete(id);
    const i = this.world.bodies.findIndex((b) => b.id === id);
    if (i >= 0) this.world.bodies.splice(i, 1);
    this.combat?.forget(id);
  }

  addZone(z: Omit<Zone, 'id'>): Zone {
    const zone: Zone = { ...z, id: ++this.idSeq };
    this.world.zones.push(zone);
    return zone;
  }

  requestHitStop(kind: HitStopKind): void {
    const seconds = this.bal.time.hitStop[kind];
    this.time.requestHitStop(seconds);
    this.events.emit('hitStop', { seconds, kind });
  }

  // ---------- stepping ----------

  /** Advance by real seconds. Fixed 240 Hz substeps run inside. */
  step(realDt: number): void {
    if (this.paused || !(realDt > 0)) return;
    const simDt = this.time.advance(Math.min(realDt, MAX_REAL_DT));
    this.acc += simDt;
    let n = 0;
    while (this.acc >= this.h && n < MAX_SUBSTEPS_PER_STEP) {
      this.substep(this.h);
      this.acc -= this.h;
      n++;
    }
    if (n === MAX_SUBSTEPS_PER_STEP) this.acc = 0;
  }

  /** True while any shot is flying. */
  get shotActive(): boolean { return this.shots.size > 0; }

  snapshot(): Snapshot {
    return {
      tick: this.tick, time: this.t, timeScale: this.time.scale, hitStop: this.time.hitStop,
      paused: this.paused, aiming: this.time.aiming, selected: this.selected,
      charges: this.charges, overdraft: this.overdraftCost(),
      arena: { w: this.world.w, d: this.world.d },
      bodies: this.world.bodies.map((b) => ({
        id: b.id, kind: b.kind, defId: b.defId, x: b.x, z: b.z, vx: b.vx, vz: b.vz, r: b.r,
        shotId: b.shotId, knock: b.knock, hp: b.hp, ...(b.kind !== 'hero' ? { ai: this.combat?.aiSnap(b) } : {}),
        ...(b.kind !== 'hero' && this.skills.isFrozen(b.id) ? { frozen: true } : {}),
        ...(b.kind !== 'hero' && this.skills.isSlowed(b.id) ? { slowed: true } : {}),
      })),
      bumpers: this.world.bumpers.map((b) => ({ ...b })),
      zones: this.world.zones.map(({ id: _id, ...z }) => ({ ...z })),
      shots: [...this.shots.values()].map((s) => ({
        id: s.id, owner: s.owner, members: [...s.members], chain: s.chain, t: s.t,
        bounces: s.bounces, overtime: s.overtime,
      })),
      team: { hp: this.team.hp, max: this.team.max, shield: this.team.shield, over: this.combat?.over ?? false },
      projectiles: this.combat?.projectileSnaps() ?? [],
      wave: this.run?.waveNo ?? this.waves?.wave ?? 0,
      rng: this.rng.state,
    };
  }

  hash(): string { return hashSnapshot(this.snapshot()); }

  // ---------- one fixed substep ----------

  private substep(dt: number): void {
    this.tick++;
    this.t += dt;
    this.events.emit('tick', { dt });
    this.waves?.update(dt);
    this.run?.update(dt);
    this.combat?.update(dt);
    this.skills.update(dt);
    const bodies = this.world.bodies;
    for (const b of bodies) this.integrate(b, dt);
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) this.collidePair(bodies[i] as Body, bodies[j] as Body);
    }
    for (const b of bodies) {
      this.collideBumpers(b);
      this.collideWalls(b);
      this.capSpeed(b);
    }
    this.tickZones(dt);
    this.tickShots(dt);
  }

  // ---------- shot budget ----------

  /** HP the next shot would cost: 0 while shots are left, else the % table step of this wave's overdraft count. */
  overdraftCost(): number {
    if (this.charges > 0 || !this.combat) return 0;
    const pct = this.bal.shots.overdraft.pct;
    const p = Math.max(0, (pct[Math.min(this.overdraftN, pct.length - 1)] as number) - this.mods.overdraftSub);
    return Math.max(1, Math.round((this.team.max * p) / 100));
  }

  /** New wave: fresh budget, overdraft counter back to 0. */
  setBudget(n: number): void {
    this.charges = n; this.overdraftN = 0;
    this.events.emit('charge', { charges: n, reason: 'wave' });
  }

  /** Pay the overdraft of the shot that just left: real HP, shield ignored; lethal leaves 1 HP once; at 1 HP the run ends. */
  private payOverdraft(): void {
    const cost = this.overdraftCost();
    this.overdraftN++;
    const t = this.team;
    let spared = false;
    if (t.hp <= 1) t.hp = 0;
    else if (t.hp <= cost) { t.hp = 1; spared = true; }
    else t.hp -= cost;
    this.events.emit('overdraft', { n: this.overdraftN, cost, hp: t.hp, lethalSpared: spared });
    if (t.hp <= 0) this.combat?.endRun();
  }

  /** Give one shot back to the player (cap +`perShotCap` per shot). Returns whether it counted. */
  refundShot(shotId: number, why: 'chain' | 'kills' | 'interrupt' | 'relic', n = 1): boolean {
    const shot = this.shots.get(shotId);
    if (!shot) return false;
    const cap = this.bal.shots.refund.perShotCap;
    const give = Math.min(n, cap - shot.refunds);
    if (give <= 0) return false;
    shot.refunds += give;
    this.charges += give;
    const owner = this.body(shot.owner);
    this.events.emit('charge', { charges: this.charges, reason: 'refund' });
    this.events.emit('shotRefund', { shotId, why, charges: this.charges, x: owner?.x ?? 0, z: owner?.z ?? 0 });
    return true;
  }

  /** A loose +1 shot (Quái Tinh Anh drop): no shot cap, floats at the spot. */
  grantShot(x: number, z: number, n = 1): void {
    this.charges += n;
    this.events.emit('charge', { charges: this.charges, reason: 'refund' });
    this.events.emit('shotRefund', { shotId: 0, why: 'relic', charges: this.charges, x, z });
  }

  private wireRefunds(): void {
    const r = this.bal.shots.refund;
    const once = (id: number, key: 'chain' | 'kills' | 'interrupt', why: 'chain' | 'kills' | 'interrupt'): void => {
      const shot = this.shots.get(id);
      if (!shot || shot.paid.has(key)) return;
      shot.paid.add(key);
      this.refundShot(id, why);
    };
    this.events.on('chain', (e) => { if (e.chain >= r.chainAt) once(e.shotId, 'chain', 'chain'); });
    this.events.on('interrupt', (e) => { once(e.shotId, 'interrupt', 'interrupt'); });
    this.events.on('kill', (e) => {
      const shot = this.shots.get(e.shotId);
      if (!shot) return;
      shot.kills++;
      if (shot.kills >= r.killsAt) once(e.shotId, 'kills', 'kills');
    });
  }

  private zoneFrictionMul(b: Body): number {
    let m = 1;
    for (const z of this.world.zones) {
      const dx = b.x - z.x;
      const dz = b.z - z.z;
      if (dx * dx + dz * dz >= z.r * z.r) continue;
      if (this.skills.immune.has(b.id) && z.frictionMul > 1) continue; // Bọ Cánh Cứng ignores goo and mud
      m *= z.frictionMul;
    }
    return m;
  }

  private integrate(b: Body, dt: number): void {
    if (b.knock > 0) b.knock = Math.max(0, b.knock - dt);
    const phys = this.bal.physics;
    const drag = b.kind === 'hero' ? phys.drag : (b.knock > 0 || !b.driven ? phys.enemyDrag : null);
    if (drag && (b.vx !== 0 || b.vz !== 0)) {
      let fm = this.world.friction * this.zoneFrictionMul(b);
      if (b.kind === 'hero') fm *= this.mods.heroFrictionMul;
      const shot = b.shotId ? this.shots.get(b.shotId) : undefined;
      if (shot?.overtime) fm *= this.bal.shot.overtimeDrag;
      const sp = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
      const ns = sp - (drag.a * fm + drag.b * fm * sp) * dt;
      if (ns < phys.vStop) {
        b.vx = 0;
        b.vz = 0;
      } else {
        const k = ns / sp;
        b.vx *= k;
        b.vz *= k;
      }
    }
    b.x += b.vx * dt;
    b.z += b.vz * dt;
  }

  private capSpeed(b: Body): void {
    const max = this.bal.physics.maxSpeed;
    const sp2 = b.vx * b.vx + b.vz * b.vz;
    if (sp2 > max * max) {
      const k = max / Math.sqrt(sp2);
      b.vx *= k;
      b.vz *= k;
    }
  }

  private shotOf(b: Body): Shot | undefined { return b.shotId ? this.shots.get(b.shotId) : undefined; }

  private countBounce(b: Body): void {
    const s = this.shotOf(b);
    if (s) s.bounces++;
  }

  private collideWalls(b: Body): void {
    const hx = this.world.w / 2;
    const hz = this.world.d / 2;
    const phys = this.bal.physics;
    const e = b.kind === 'hero' ? Math.min(Math.max(1, this.mods.bounceMul), phys.restitution.wall * b.bounce * this.mods.bounceMul) : phys.restitution.enemyWall;
    const hit = (nx: number, nz: number, vn: number): void => {
      if (vn < 0.5) return;
      this.countBounce(b);
      this.events.emit('wall', {
        bodyId: b.id, bodyKind: b.kind, defId: b.defId, shotId: b.shotId,
        x: b.x, z: b.z, nx, nz, speed: vn,
      });
    };
    if (b.x - b.r < -hx) {
      b.x = -hx + b.r;
      if (b.vx < 0) { const vn = -b.vx; b.vx = vn * e; hit(1, 0, vn); }
    } else if (b.x + b.r > hx) {
      b.x = hx - b.r;
      if (b.vx > 0) { const vn = b.vx; b.vx = -vn * e; hit(-1, 0, vn); }
    }
    if (b.z - b.r < -hz) {
      b.z = -hz + b.r;
      if (b.vz < 0) { const vn = -b.vz; b.vz = vn * e; hit(0, 1, vn); }
    } else if (b.z + b.r > hz) {
      b.z = hz - b.r;
      if (b.vz > 0) { const vn = b.vz; b.vz = -vn * e; hit(0, -1, vn); }
    }
  }

  private collideBumpers(b: Body): void {
    for (const bp of this.world.bumpers) {
      const dx = b.x - bp.x;
      const dz = b.z - bp.z;
      const min = b.r + bp.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2);
      const nx = d > 1e-9 ? dx / d : 1;
      const nz = d > 1e-9 ? dz / d : 0;
      b.x = bp.x + nx * min;
      b.z = bp.z + nz * min;
      const vn = b.vx * nx + b.vz * nz;
      if (vn >= 0) continue;
      const k = b.kind === 'hero' ? 1 + bp.boost * this.mods.bounceMul : 1 + this.bal.physics.restitution.enemyWall;
      b.vx -= vn * k * nx;
      b.vz -= vn * k * nz;
      if (-vn >= 0.5) {
        this.countBounce(b);
        this.events.emit('bumper', {
          bodyId: b.id, bodyKind: b.kind, defId: b.defId, shotId: b.shotId,
          kind: bp.kind, x: b.x, z: b.z, speed: -vn,
        });
      }
    }
  }

  private collidePair(a: Body, b: Body): void {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const min = a.r + b.r;
    const d2 = dx * dx + dz * dz;
    if (d2 >= min * min) return;
    if ((a.kind === 'hero') !== (b.kind === 'hero') && a.kind !== 'boss' && b.kind !== 'boss') {
      const h = a.kind === 'hero' ? a : b;
      if (this.skills.isPhasing(h)) { this.skills.phaseHit(h, h === a ? b : a); return; }
    }
    const d = Math.sqrt(d2);
    const nx = d > 1e-9 ? dx / d : 1;
    const nz = d > 1e-9 ? dz / d : 0;
    const wa = 1 / a.mass;
    const wb = 1 / b.mass;
    const ws = wa + wb;
    // Anti-stuck: push apart along the normal first, shared by inverse mass.
    const overlap = min - d;
    a.x -= nx * overlap * (wa / ws);
    a.z -= nz * overlap * (wa / ws);
    b.x += nx * overlap * (wb / ws);
    b.z += nz * overlap * (wb / ws);

    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel >= 0) return;
    const impact = -rel;
    const preSpeedA = Math.sqrt(a.vx * a.vx + a.vz * a.vz);
    const preSpeedB = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    const preAvx = a.vx; const preAvz = a.vz;
    const preBvx = b.vx; const preBvz = b.vz;

    const rest = this.bal.physics.restitution;
    const heroA = a.kind === 'hero';
    const heroB = b.kind === 'hero';
    const e = heroA && heroB ? rest.heroHero : heroA || heroB ? rest.heroEnemy : rest.enemyEnemy;
    const j = (-(1 + e) * rel) / ws;
    a.vx -= j * wa * nx; a.vz -= j * wa * nz;
    b.vx += j * wb * nx; b.vz += j * wb * nz;
    const cx = a.x + nx * a.r;
    const cz = a.z + nz * a.r;

    if (heroA && heroB) {
      this.heroBump(a, b, impact, preSpeedA, preSpeedB, cx, cz);
    } else if (heroA !== heroB) {
      const hero = heroA ? a : b;
      const enemy = heroA ? b : a;
      const hn = heroA ? 1 : -1; // normal pointing from hero to enemy
      const pre = heroA ? { vx: preAvx, vz: preAvz } : { vx: preBvx, vz: preBvz };
      if (this.combat?.enemyStrikes(hero, enemy, cx, cz)) return;
      this.heroHitsEnemy(hero, enemy, impact, pre.vx, pre.vz, nx * hn, nz * hn, cx, cz);
    } else {
      if (impact >= 1) this.events.emit('enemyContact', { aId: a.id, bId: b.id, relSpeed: impact, x: cx, z: cz });
    }
  }

  private heroHitsEnemy(hero: Body, enemy: Body, impact: number, preVx: number, preVz: number,
    nx: number, nz: number, cx: number, cz: number): void {
    const combat = this.bal.combat;
    if (impact < combat.minImpact) return;
    if (this.combat && hero.shotId === 0) return; // walking contact does no damage
    // Carry-through: keep at least carryMin of the pre-impact speed so one shot can hit 2-3 things.
    const pre = Math.sqrt(preVx * preVx + preVz * preVz);
    const target = this.bal.physics.carryMin * pre;
    const sp = Math.sqrt(hero.vx * hero.vx + hero.vz * hero.vz);
    if (sp < target) {
      let dx: number; let dz: number;
      if (sp > 1e-6) { dx = hero.vx / sp; dz = hero.vz / sp; }
      else {
        // Reflected direction of the incoming velocity about the contact normal.
        const vn = preVx * nx + preVz * nz;
        dx = preVx - 2 * vn * nx; dz = preVz - 2 * vn * nz;
        const l = Math.sqrt(dx * dx + dz * dz) || 1;
        dx /= l; dz /= l;
      }
      hero.vx = dx * target;
      hero.vz = dz * target;
    }
    enemy.knock = combat.knockTime;
    if (this.mods.knockbackMul !== 1) { enemy.vx *= this.mods.knockbackMul; enemy.vz *= this.mods.knockbackMul; }
    const shot = this.shotOf(hero);
    this.events.emit('enemyHit', {
      shotId: shot?.id ?? 0, chain: shot?.chain ?? 0, heroId: hero.defId, heroBodyId: hero.id,
      enemyId: enemy.id, enemyDef: enemy.defId, impact, x: cx, z: cz, nx, nz, hvx: preVx, hvz: preVz,
    });
    this.requestHitStop(enemy.kind === 'boss' ? 'big' : 'enemy');
  }

  private heroBump(a: Body, b: Body, impact: number, preA: number, preB: number, cx: number, cz: number): void {
    const cfg = this.bal.chain;
    if (impact < cfg.minRelSpeed) return;
    const striker = preA >= preB ? a : b;
    const struck = striker === a ? b : a;
    const shot = this.shotOf(striker) ?? this.shotOf(struck);
    if (!shot) return;
    const key = Math.min(a.id, b.id) * 65536 + Math.max(a.id, b.id);
    const last = this.pairLast.get(key);
    if (last !== undefined && this.t - last < cfg.pairCooldown) return;
    this.pairLast.set(key, this.t);
    for (const body of [striker, struck]) {
      if (body.shotId === shot.id) continue;
      this.shots.get(body.shotId)?.members.delete(body.id);
      body.shotId = shot.id;
      shot.members.add(body.id);
    }
    shot.chain += 1;
    this.events.emit('allyBump', {
      shotId: shot.id, chain: shot.chain, striker: striker.defId, struck: struck.defId,
      strikerId: striker.id, struckId: struck.id, x: cx, z: cz, relSpeed: impact,
    });
    this.events.emit('chain', { shotId: shot.id, chain: shot.chain });
    this.requestHitStop(shot.chain >= 3 ? 'big' : 'ally');
  }

  private tickZones(dt: number): void {
    const zs = this.world.zones;
    for (let i = zs.length - 1; i >= 0; i--) {
      const z = zs[i] as Zone;
      if (z.life === Infinity) continue;
      z.life -= dt;
      if (z.life <= 0) zs.splice(i, 1);
    }
  }

  private tickShots(dt: number): void {
    if (this.shots.size === 0) return;
    const cfg = this.bal.shot;
    for (const shot of this.shots.values()) {
      shot.t += dt;
      if (!shot.overtime && (shot.t >= cfg.maxTime || shot.bounces >= cfg.maxBounces)) {
        shot.overtime = true;
        this.events.emit('overtime', { shotId: shot.id });
      }
      let resting = true;
      for (const id of shot.members) {
        const b = this.body(id);
        if (b && (b.vx !== 0 || b.vz !== 0)) { resting = false; break; }
      }
      if (!resting) continue;
      for (const id of shot.members) {
        const b = this.body(id);
        if (b && b.shotId === shot.id) b.shotId = 0;
      }
      this.shots.delete(shot.id);
      this.events.emit('shotEnd', { shotId: shot.id, chain: shot.chain, duration: shot.t, bounces: shot.bounces });
    }
  }
}

export function createGame(data: GameData, seed: number, opts?: GameOptions): Game {
  return new Game(data, seed, opts);
}

