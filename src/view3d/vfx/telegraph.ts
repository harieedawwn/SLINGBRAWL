import * as THREE from 'three';
import type { FireLane } from '../../core/events';
import type { BodySnap, ProjectileSnap, Snapshot } from '../../core/sim/types';

interface Slot { ring: THREE.Mesh; fill: THREE.Mesh; lane: THREE.Mesh; tip: THREE.Mesh }

const RED = 0xff3b30;
/** Floor-puddle colours by zone kind: [colour, emissive]. */
const PUDDLE: Record<string, [number, number]> = { goo: [0x6b3fa0, 0x000000], oil: [0xb9741a, 0x2a1400], hot_sauce: [0xd8312e, 0x6a1208] };

/** Combat floor readouts: red filling ring + attack lane under winding-up enemies, projectiles and goo puddles. All pooled. */
export class CombatFloor {
  private readonly slots: Slot[] = [];
  private readonly shots: THREE.Mesh[] = [];
  private readonly puddles: THREE.Mesh[] = [];
  private readonly laneFx: { mesh: THREE.Mesh; until: number; dur: number; hot: boolean; lane: FireLane }[] = [];
  private now = 0; private aw = 13.4; private ad = 8.4;
  private readonly ringMat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false });
  private readonly fillMat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
  private readonly laneMat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false });

  constructor(scene: THREE.Scene, private readonly colorOf: (def: string) => number) {
    const ringG = new THREE.RingGeometry(0.9, 1, 48);
    const disc = new THREE.CircleGeometry(1, 40);
    const lane = new THREE.PlaneGeometry(1, 1); lane.translate(0, 0.5, 0); // origin at the near end, +y = forward
    const tip = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 0.75)]));
    const flat = (m: THREE.Mesh): THREE.Mesh => { m.rotation.x = -Math.PI / 2; m.visible = false; m.layers.set(1); m.renderOrder = 2; scene.add(m); return m; };
    for (let i = 0; i < 16; i++) {
      this.slots.push({
        ring: flat(new THREE.Mesh(ringG, this.ringMat)), fill: flat(new THREE.Mesh(disc, this.fillMat.clone())),
        lane: flat(new THREE.Mesh(lane, this.laneMat.clone())), tip: flat(new THREE.Mesh(tip, this.ringMat)),
      });
    }
    const sph = new THREE.SphereGeometry(1, 16, 12);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(sph, new THREE.MeshStandardMaterial({ roughness: 0.25, emissive: 0x000000 }));
      m.visible = false; m.castShadow = true; scene.add(m); this.shots.push(m);
    }
    const band = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(band, new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.layers.set(1); m.renderOrder = 2; scene.add(m);
      this.laneFx.push({ mesh: m, until: 0, dur: 1, hot: false, lane: { axis: 'z', c: 0, w: 1 } });
    }
    const cyl = new THREE.CylinderGeometry(1, 1, 0.04, 40);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(cyl, new THREE.MeshStandardMaterial({ color: 0x6b3fa0, roughness: 0.2, transparent: true, opacity: 0.8 }));
      m.visible = false; m.receiveShadow = true; m.layers.set(1); scene.add(m); this.puddles.push(m);
    }
  }

  /** Fire lanes on the floor: a red band while the boss winds up, a hot orange one while it burns. */
  showLanes(lanes: FireLane[], dur: number, hot: boolean): void {
    for (const l of lanes) {
      const f = this.laneFx.find((q) => q.until <= this.now) ?? this.laneFx[0]!;
      f.lane = l; f.dur = dur; f.until = this.now + dur; f.hot = hot;
    }
  }

  private lanes(t: number): void {
    for (const f of this.laneFx) {
      const m = f.mesh; const left = f.until - t;
      if (left <= 0) { m.visible = false; continue; }
      const k = left / f.dur; const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.setHex(f.hot ? 0xff8a1f : RED);
      mat.opacity = f.hot ? 0.55 + 0.25 * Math.sin(t * 30) : 0.18 + 0.25 * (1 - k);
      const len = (f.lane.axis === 'z' ? this.aw : this.ad);
      m.scale.set(f.lane.axis === 'z' ? len : f.lane.w, f.lane.axis === 'z' ? f.lane.w : len, 1);
      m.position.set(f.lane.axis === 'z' ? 0 : f.lane.c, 0.062, f.lane.axis === 'z' ? f.lane.c : 0);
      m.visible = true;
    }
  }

  update(snap: Snapshot, t: number): void {
    this.now = t; this.aw = snap.arena.w; this.ad = snap.arena.d;
    this.lanes(t);
    let n = 0;
    for (const b of snap.bodies) {
      const a = b.ai;
      if (!a || a.state !== 'windup' || n >= this.slots.length) continue;
      const s = this.slots[n++]!;
      this.place(s, b, a.p, t);
    }
    for (let i = n; i < this.slots.length; i++) { const s = this.slots[i]!; s.ring.visible = s.fill.visible = s.lane.visible = s.tip.visible = false; }
    this.projectiles(snap.projectiles, t);
    this.zones(snap);
  }

  private place(s: Slot, b: BodySnap, p: number, t: number): void {
    const a = b.ai!;
    const R = a.ring;
    const pulse = 1 + 0.04 * Math.sin(t * 22);
    s.ring.position.set(b.x, 0.06, b.z); s.ring.scale.setScalar(R * pulse); s.ring.visible = true;
    s.fill.position.set(b.x, 0.055, b.z); s.fill.scale.setScalar(Math.max(0.01, R * p * 0.9)); s.fill.visible = true;
    // Readability: fill and lane darken as the wind-up fills; the last quarter blinks ("now!").
    const blink = p > 0.75 && Math.sin(t * 38) > 0 ? 0.22 : 0;
    (s.fill.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.25 * p + blink;
    (s.lane.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.2 * p + blink * 0.8;
    const showLane = a.lane > 0;
    const ang = Math.atan2(a.fx, a.fz); // heading around +z
    for (const m of [s.lane, s.tip]) {
      m.visible = showLane;
      m.position.set(b.x + a.fx * b.r, 0.058, b.z + a.fz * b.r);
      m.rotation.set(-Math.PI / 2, ang + Math.PI, 0, 'YXZ');
    }
    if (showLane) {
      const len = Math.max(0.5, a.lane - b.r);
      const w = b.r * 1.3;
      s.lane.scale.set(w, len, 1);
      s.tip.position.set(b.x + a.fx * (b.r + len), 0.059, b.z + a.fz * (b.r + len));
      s.tip.scale.set(w * 1.25, w * 1.1, 1);
    }
  }

  private projectiles(list: ProjectileSnap[], t: number): void {
    for (let i = 0; i < this.shots.length; i++) {
      const m = this.shots[i]!; const p = list[i];
      if (!p) { m.visible = false; continue; }
      const mat = m.material as THREE.MeshStandardMaterial;
      const col = p.deflected ? 0xffe066 : p.ice ? 0xbfe8ff : this.colorOf(p.def);
      mat.color.setHex(col); mat.emissive.setHex(p.deflected ? 0x6a5000 : 0x000000);
      m.position.set(p.x, 0.5 + 0.05 * Math.sin(t * 20 + i), p.z); m.scale.setScalar(p.r * (1.1 + 0.1 * Math.sin(t * 25)));
      m.visible = true;
    }
  }

  private zones(snap: Snapshot): void {
    let n = 0;
    for (const z of snap.zones) {
      const floorZone = z.kind === 'oil'; // permanent biome oil is drawn here too
      if ((!floorZone && (z.life === Infinity || z.life === null)) || z.kind === 'frost' || z.kind === 'slick' || n >= this.puddles.length) continue; // frost + slick: vfx/skills
      const m = this.puddles[n++]!;
      m.position.set(z.x, floorZone ? 0.02 : 0.03, z.z); m.scale.set(z.r, 1, z.r); m.visible = true;
      const mat = m.material as THREE.MeshStandardMaterial;
      const [col, em] = PUDDLE[z.kind] ?? PUDDLE.goo!;
      mat.color.setHex(col); mat.emissive.setHex(em);
      mat.opacity = floorZone ? 0.78 : Math.min(0.8, z.life * 1.6);
    }
    for (let i = n; i < this.puddles.length; i++) this.puddles[i]!.visible = false;
  }
}
