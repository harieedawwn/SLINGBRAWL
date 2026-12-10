import { setSurfaceQuality } from './materials/proceduralTextures';
import * as THREE from 'three';
import type { GameData } from '../data';
import type { Snapshot } from '../core/sim';
import type { AiSnap, BodySnap } from '../core/sim/types';
import { shakeMul } from '../platform/settings';
import { AimView } from './aim';
import { HpBars } from './hpbars';
import { buildArena, type ArenaView } from './arena';
import { EXPR, type Actor } from './actors/actor';
import { buildEnemy, buildHero } from './actors/recipes';
import { renderPortrait } from '../ui/portraits/render';
import { fitCamera, type FitPoint } from './camera';
import { dprCap } from './quality';
import { createStage, skyTexture, type Stage } from './scene';
import { angLerp, clamp, lerp, rand, sharedTextures } from './util';
import { Decals } from './vfx/decals';
import { CombatFloor } from './vfx/telegraph';
import { Particles } from './vfx/particles';
import type { EventBus } from '../core/events';
import { Trail } from './vfx/trail';
import { bindImpact, defOf, NO_COSMETICS, setTrailColor, wearHat, type Equipped } from './actors/cosmetics';

const TRAIL_COLORS = [0xffa93a, 0x3fd6d2, 0xff7aa8];

interface ActorState {
  id: number; kind: BodySnap['kind']; actor: Actor; slot: number;
  face: number; expr: number; exprT: number; blinkT: number; hurtT: number; spawnT: number; deadT: number;
  trail?: Trail; ai?: AiSnap; starT: number; x: number; z: number; vx: number; vz: number; alive: boolean;
}

/** What the input layer is doing, read by the view each frame. */
export interface AimState { heroBodyId: number; dirX: number; dirZ: number; power: number; active: boolean }

export class View {
  readonly stage: Stage;
  arena: ArenaView;
  /** Biome whose court is on screen. */
  biomeId: string;
  private layoutArgs: [number, number, number, number] | undefined;
  readonly fxAdd: Particles;
  readonly fxNorm: Particles;
  readonly fxStar: Particles;
  readonly decals: Decals;
  readonly aim: AimView;
  private readonly hpBars: HpBars;
  readonly floor: CombatFloor;
  /** Menu screens: the squad hops on the rooftop instead of waiting for a shot. */
  menu = false;
  readonly aimState: AimState = { heroBodyId: 0, dirX: 0, dirZ: 1, power: 0, active: false };
  readonly actors = new Map<number, ActorState>();
  private readonly camBase = new THREE.Vector3();
  private shakePx = 0;
  worldPerPx = 0.02;
  size = { w: 1, h: 1 };
  private elapsed = 0;
  private lastSimTime = 0;
  private heroSlot = 0;
  private enemySlot = 0;
  private pixelRatio = 1;
  private gfx = 2;
  /** The next shot costs HP (P15 overdraft): aiming heroes wear the grim grin. */
  private debt = false;
  private frameAvg = 16;
  private slowFor = 0;
  /** Latest snapshot (for input picking and HUD). */
  snap: Snapshot | undefined;
  private readonly tmpV = new THREE.Vector3();
  isWindup: (id: number) => boolean = () => false;

  constructor(canvas: HTMLCanvasElement, readonly data: GameData, biomeId: string) {
    const biome = data.biomes.find((b) => b.id === biomeId) ?? data.biomes[0]!;
    this.biomeId = biome.id;
    this.stage = createStage(canvas, [biome.palette.sky[0] ?? '#6fa9de', biome.palette.sky[1] ?? '#f3dcc0']);
    this.arena = buildArena(biome);
    this.stage.scene.add(this.arena.group);
    const T = sharedTextures();
    const { scene, camera } = this.stage;
    this.fxAdd = new Particles(T.dot, 500, THREE.AdditiveBlending, scene, camera);
    this.fxNorm = new Particles(T.dot, 400, THREE.NormalBlending, scene, camera);
    this.fxStar = new Particles(T.star, 80, THREE.NormalBlending, scene, camera);
    this.decals = new Decals(scene, T.splat);
    this.aim = new AimView(scene);
    this.hpBars = new HpBars(scene, camera, (id) => !!data.enemies.find((e) => e.id === id)?.elite);
    this.floor = new CombatFloor(scene, (def) => {
      const c = data.enemies.find((e) => e.id === def)?.model.colors?.[0] ?? '#8a4bd0';
      return new THREE.Color(c).getHex();
    });
    this.isWindup = (id) => this.snap?.bodies.find((b) => b.id === id)?.ai?.state === 'windup';
  }

  // ---------- quality ----------
  setGraphics(level: number): void {
    this.gfx = clamp(level, 0, 2);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, dprCap(this.gfx));
    const { renderer } = this.stage;
    this.stage.applyQuality(this.gfx);
    setSurfaceQuality(this.gfx);
    renderer.setPixelRatio(this.pixelRatio);
    renderer.setSize(this.size.w, this.size.h, false);
  }

  /** Screen box (CSS px) of the wall graffiti, for layout checks. Null when the biome has none. */
  graffitiRect(): { x: number; y: number; w: number; h: number } | null {
    const tag = this.arena.tag as THREE.Mesh | undefined;
    if (!tag) return null;
    const cam = this.stage.camera; cam.updateMatrixWorld(true); tag.updateWorldMatrix(true, false);
    const gp = (tag.geometry as THREE.PlaneGeometry).parameters;
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const v = this.tmpV.set((sx * gp.width) / 2, (sy * gp.height) / 2, 0).applyMatrix4(tag.matrixWorld).project(cam);
      const px = (v.x * 0.5 + 0.5) * this.size.w; const py = (-v.y * 0.5 + 0.5) * this.size.h;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  // ---------- biome ----------
  /** Swap the court (walls, props, sky) when the run walks into another biome. Actors and effects stay. */
  setBiome(id: string): void {
    if (id === this.biomeId) return;
    const biome = this.data.biomes.find((b) => b.id === id);
    if (!biome) return;
    const { scene, renderer } = this.stage;
    scene.remove(this.arena.group);
    this.arena.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    this.arena = buildArena(biome);
    scene.add(this.arena.group);
    const old = scene.background;
    scene.background = skyTexture([biome.palette.sky[0] ?? '#6fa9de', biome.palette.sky[1] ?? '#f3dcc0']);
    if (old instanceof THREE.Texture) old.dispose();
    this.biomeId = id;
    this.decals.clear();
    if (this.layoutArgs) this.resize(...this.layoutArgs);
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------- layout ----------
  /** Size the canvas and fit the court between the HUD bands (pixel rows from the top of the app). */
  resize(w: number, h: number, freeTop: number, freeBottom: number): void {
    this.size = { w, h };
    this.layoutArgs = [w, h, freeTop, freeBottom];
    const { renderer, camera } = this.stage;
    renderer.setPixelRatio(this.pixelRatio);
    renderer.setSize(w, h, false);
    const a = this.snap?.arena ?? { w: 13.4, d: 8.4 };
    const court: FitPoint[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) court.push({ x: sx * (a.w / 2 + 0.1), y: 0, z: sz * (a.d / 2 + 0.05) });
    for (const b of this.arena.bumpers) {
      const top = b.kind === 'hydrant' ? 1.3 * (b.r / 0.45) : b.kind === 'half_tyre' ? b.r : 0.95 * (b.r / 0.72);
      court.push({ x: b.x - b.r, y: top, z: b.z - b.r }, { x: b.x + b.r, y: top, z: b.z - b.r }, { x: b.x - b.r, y: 0, z: b.z + b.r }, { x: b.x + b.r, y: 0, z: b.z + b.r });
    }
    const fit = fitCamera(camera, w, h, freeTop, freeBottom, court, this.arena.showcase);
    this.worldPerPx = fit.worldPerPx;
    this.camBase.copy(camera.position);
  }

  toScreen(x: number, y: number, z: number, out: { x: number; y: number }): { x: number; y: number } {
    this.tmpV.set(x, y, z).project(this.stage.camera);
    out.x = (this.tmpV.x * 0.5 + 0.5) * this.size.w;
    out.y = (-this.tmpV.y * 0.5 + 0.5) * this.size.h;
    return out;
  }

  // ---------- actors ----------
  private ensureActor(b: BodySnap): ActorState {
    let st = this.actors.get(b.id);
    if (st) return st;
    let actor: Actor; let slot: number;
    if (b.kind === 'hero') {
      const def = this.data.heroes.find((d) => d.id === b.defId) ?? this.data.heroes[0]!;
      actor = buildHero(def); slot = this.heroSlot++;
    } else {
      const def = this.data.enemies.find((d) => d.id === b.defId) ?? this.data.bosses.find((d) => d.id === b.defId) ?? this.data.enemies[0]!;
      slot = this.enemySlot++; actor = buildEnemy(def, slot);
    }
    this.stage.scene.add(actor.root);
    st = {
      id: b.id, kind: b.kind, actor, slot, face: b.kind === 'hero' ? rand(-0.3, 0.3) : -Math.PI / 2,
      expr: 0, exprT: 0, blinkT: rand(1, 4), hurtT: 0, spawnT: b.kind === 'hero' ? 0 : 0.0001, deadT: 0, starT: 0,
      x: b.x, z: b.z, vx: 0, vz: 0, alive: true,
    };
    if (b.kind === 'hero') { st.trail = new Trail(TRAIL_COLORS[slot % TRAIL_COLORS.length]!, this.stage.scene); this.dress(st); }
    else { this.decals.ring(b.x, b.z, 0xffffff, 1.6, 0.3); this.dust(b.x, b.z, 10); }
    this.actors.set(b.id, st);
    return st;
  }

  /** Cosmetics the player has equipped (hat, trail colour, impact sparks). */
  equipped: Equipped = NO_COSMETICS;
  private dress(st: ActorState): void {
    wearHat(st.actor, defOf(this.data, this.equipped.hat));
    const tr = defOf(this.data, this.equipped.trail);
    if (st.trail) setTrailColor(st.trail, tr ? Number.parseInt(String(tr.params.color).slice(1), 16) : TRAIL_COLORS[st.slot % TRAIL_COLORS.length]!);
  }
  setCosmetics(e: Equipped): void { this.equipped = e; for (const st of this.actors.values()) if (st.kind === 'hero') this.dress(st); }
  /** Hit sparks of the equipped impact effect. */
  bindCosmetics(bus: EventBus): () => void { return bindImpact(bus, { add: this.fxAdd, norm: this.fxNorm }, () => defOf(this.data, this.equipped.impact)); }

  actor(id: number): ActorState | undefined { return this.actors.get(id); }

  setExpr(id: number, name: keyof typeof EXPR, t: number): void {
    const st = this.actors.get(id);
    if (st) { st.expr = EXPR[name]; st.exprT = t; }
  }

  /** Wave cleared: every hero shows star eyes for a moment. */
  cheer(): void { for (const st of this.actors.values()) if (st.kind === 'hero') { st.expr = EXPR.victory; st.exprT = 1.6; } }

  shake(px: number): void { this.shakePx = Math.max(this.shakePx, px * shakeMul()); }

  dust(x: number, z: number, n: number): void {
    for (let i = 0; i < n; i++) this.fxNorm.emit({ x, y: 0.3, z, vx: rand(-2, 2), vy: rand(0.5, 2), vz: rand(-2, 2), life: 0.5, size: 0.4, size1: 0.8, color: 0xe8e0d0, g: 1 });
  }

  /** Remove the visual of a body that left the sim with a quick shrink. */
  private retire(st: ActorState): void { st.alive = false; st.deadT = 0; }

  // ---------- frame ----------
  frame(snap: Snapshot, dt: number): void {
    this.snap = snap;
    this.elapsed += dt;
    let simDt = snap.time - this.lastSimTime;
    if (simDt < 0 || simDt > 0.25) simDt = 0;
    this.lastSimTime = snap.time;
    const t = this.elapsed;

    for (const b of snap.bodies) {
      const st = this.ensureActor(b);
      st.x = b.x; st.z = b.z; st.vx = b.vx; st.vz = b.vz; st.ai = b.ai;
      if (!st.alive) { st.alive = true; st.actor.root.visible = true; }
    }
    for (const st of this.actors.values()) {
      if (st.alive && !snap.bodies.some((b) => b.id === st.id)) this.retire(st);
    }
    this.debt = snap.overdraft > 0;
    for (const st of this.actors.values()) {
      if (st.kind === 'hero') this.heroFrame(st, dt, simDt, t);
      else this.enemyFrame(st, dt, simDt, t);
    }

    this.floor.update(snap, t);
    this.arena.update(dt);
    this.fxAdd.update(simDt); this.fxNorm.update(simDt); this.fxStar.update(simDt);
    this.decals.update(simDt, dt);

    // selection ring + aim
    const a = this.aimState;
    const sel = snap.bodies.find((b) => b.kind === 'hero' && b.defId === snap.selected);
    const showAim = a.active && a.power > 0;
    this.aim.sel.visible = !!sel && !showAim && Math.hypot(sel.vx, sel.vz) < 0.5;
    if (sel) { this.aim.sel.position.set(sel.x, 0.03, sel.z); this.aim.sel.scale.setScalar(1 + 0.05 * Math.sin(t * 4)); }
    const hero = showAim ? snap.bodies.find((b) => b.id === a.heroBodyId) : undefined;
    if (hero && showAim) {
      const bal = this.data.balance.aim;
      this.aim.draw({
        hero, dirX: a.dirX, dirZ: a.dirZ, power: a.power, length: bal.previewBase + bal.previewPerPower * a.power,
        arena: snap.arena, bumpers: snap.bumpers, bodies: snap.bodies, isWindup: this.isWindup, debt: snap.overdraft > 0,
      }, t);
    } else this.aim.hide();
    this.hpBars.update(snap.bodies, this.worldPerPx, this.aim.hitId);

    // camera shake
    const cam = this.stage.camera;
    this.shakePx *= Math.exp(-dt * 16);
    cam.position.copy(this.camBase);
    if (this.shakePx > 0.2) { const s = this.shakePx * this.worldPerPx; cam.position.x += rand(-s, s); cam.position.y += rand(-s, s) * 0.6; }

    this.render();
    this.adapt(dt);
  }

  render(): void {
    const { renderer, scene, camera } = this.stage;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  /** Adaptive quality: once per session, drop one notch after 3 s averaging < 45 fps (> 22 ms/frame). */
  private adapt(dt: number): void {
    if (this.dropped) return;
    this.frameAvg = this.frameAvg * 0.95 + dt * 1000 * 0.05;
    if (this.frameAvg > 22 && this.gfx > 0) {
      this.slowFor += dt;
      if (this.slowFor > 3) { this.dropped = true; this.onAutoDrop?.(this.gfx - 1); }
    } else this.slowFor = 0;
  }
  private dropped = false;
  onAutoDrop?: (level: number) => void;

  private heroFrame(st: ActorState, dt: number, simDt: number, t: number): void {
    const v = st.actor;
    if (!st.alive) { v.root.visible = false; return; }
    const sp = Math.hypot(st.vx, st.vz);
    v.root.position.set(st.x, 0, st.z);
    if (this.menu) {
      const ph = (t * 1.7 + st.slot * 0.37) % 1;
      const hop = Math.sin(ph * Math.PI);
      v.root.position.y = hop * 0.5;
      v.rig.stTarget = 1 + (ph < 0.12 || ph > 0.9 ? -0.12 : hop * 0.12); v.rig.vqTarget = 1;
      v.rig.update(simDt || dt, undefined);
      st.face = angLerp(st.face, 0.5 + 0.2 * Math.sin(t * 0.8 + st.slot), Math.min(1, dt * 6));
      v.rig.yaw.rotation.y = st.face; v.rig.tilt.rotation.x = 0;
      v.blob.scale.setScalar(1 - hop * 0.25);
      v.setExpr(st.blinkT < 0 ? EXPR.blink : EXPR.idle);
      st.blinkT -= dt; if (st.blinkT < -0.12) st.blinkT = rand(2, 5);
      st.trail?.update(st.x, st.z, 0, simDt);
      return;
    }
    v.root.position.y = 0;
    const a = this.aimState;
    const aiming = a.active && a.power > 0 && a.heroBodyId === st.id;
    let target: number;
    if (aiming) target = Math.atan2(a.dirX, a.dirZ);
    else if (sp > 1.2) target = Math.atan2(st.vx, st.vz);
    else target = angLerp(st.face, 0.25 * Math.sin(t * 0.4 + st.slot * 2), 0.02);
    st.face = angLerp(st.face, target, Math.min(1, (aiming ? 18 : 9) * dt));
    v.rig.yaw.rotation.y = st.face;
    v.rig.tilt.rotation.x = lerp(v.rig.tilt.rotation.x, aiming ? -0.18 * a.power : clamp(sp / 22, 0, 1) * 0.3, Math.min(1, dt * 10));
    if (aiming) {
      v.rig.stTarget = 1 + 0.3 * a.power; v.rig.vqTarget = 1 - 0.1 * a.power;
      v.rig.update(dt, Math.atan2(-a.dirZ, a.dirX));
      if (a.power > 0.85) v.root.position.x += Math.sin(t * 70) * 0.012;
    } else {
      v.rig.stTarget = 1 + clamp(sp / 19.5, 0, 1) * 0.3;
      v.rig.vqTarget = 1 + (sp < 0.1 ? 0.012 * Math.sin(t * 2.2 + st.slot) : 0);
      v.rig.update(simDt, sp > 0.5 ? Math.atan2(-st.vz, st.vx) : undefined);
    }
    st.exprT -= dt; st.blinkT -= dt;
    let e: number;
    if (st.exprT > 0) e = st.expr;
    else if (aiming) e = this.debt ? EXPR.overdraft : EXPR.aim;
    else if (sp > 4) e = EXPR.fly;
    else if (st.blinkT < 0) { e = EXPR.blink; if (st.blinkT < -0.12) st.blinkT = rand(2, 5); }
    else e = EXPR.idle;
    v.setExpr(e);
    v.flash.value *= Math.exp(-dt * 14);
    v.blob.scale.setScalar(1 + (v.rig.vq.a - 1) * 0.6);
    st.trail?.update(st.x, st.z, sp, simDt);
  }

  private enemyFrame(st: ActorState, dt: number, simDt: number, t: number): void {
    const v = st.actor;
    if (!st.alive) {
      st.deadT += simDt;
      const s = Math.max(0, 1 - st.deadT / 0.12);
      v.root.scale.setScalar(s); v.root.visible = s > 0.01;
      if (st.deadT > 1) { this.stage.scene.remove(v.root); this.actors.delete(st.id); }
      return;
    }
    v.root.visible = true;
    v.root.position.set(st.x, 0, st.z);
    if (st.spawnT > 0) {
      st.spawnT += dt; const u = clamp(st.spawnT / 0.35, 0, 1);
      v.root.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.25 * (1 - u) - (1 - u) * (1 - u) * 0.9);
      if (u >= 1) { st.spawnT = 0; v.root.scale.setScalar(1); }
    }
    // face the lane while winding up / attacking, otherwise the nearest hero
    const ai = st.ai;
    let fx = 0; let fz = 1;
    if (ai) { fx = ai.fx; fz = ai.fz; }
    else {
      let best = 1e9;
      for (const o of this.actors.values()) {
        if (o.kind !== 'hero') continue;
        const dx = o.x - st.x; const dz = o.z - st.z; const d = dx * dx + dz * dz;
        if (d < best) { best = d; fx = dx; fz = dz; }
      }
    }
    const winding = ai?.state === 'windup';
    st.face = angLerp(st.face, Math.atan2(fx, fz), Math.min(1, dt * (winding || ai?.state === 'attack' ? 14 : 4)));
    v.rig.yaw.rotation.y = st.face;
    const sp = Math.hypot(st.vx, st.vz);
    const p = winding ? ai!.p : 0;
    v.rig.vqTarget = 1 + 0.03 * Math.sin(t * 3 + st.slot) + (winding ? 0.1 * p * Math.sin(t * (24 + 20 * p)) - 0.06 * p : 0);
    v.rig.stTarget = 1 + clamp(sp / 14, 0, 0.3);
    v.rig.update(simDt, sp > 0.5 ? Math.atan2(-st.vz, st.vx) : undefined);
    st.hurtT -= dt;
    const stunned = ai?.state === 'stun';
    v.setExpr(stunned || st.hurtT > 0 ? 1 : 0);
    v.flash.value = Math.max(v.flash.value * Math.exp(-dt * 14), winding ? 0.18 * p * (0.6 + 0.4 * Math.sin(t * 30)) : 0);
    if (stunned) {
      st.starT -= dt;
      if (st.starT <= 0) {
        st.starT = 0.09;
        const a = t * 7; const h = 0.9 + st.actor.root.scale.y * 0.55 * (v.rig.tilt.scale.y || 1);
        this.fxStar.emit({ x: st.x + Math.cos(a) * 0.5, y: h, z: st.z + Math.sin(a) * 0.5, vx: 0, vy: 0.2, vz: 0, life: 0.45, size: 0.3, size1: 0.12, color: 0xffe066 });
      }
    }
  }

  /** Render a hero once into a small square image for the HUD portrait (cached). */
  portrait(heroId: string, size = 128): string {
    const def = this.data.heroes.find((d) => d.id === heroId);
    if (!def) return '';
    return renderPortrait(this.stage.renderer, this.stage.scene.environment, heroId, () => buildHero(def), size);
  }
}
