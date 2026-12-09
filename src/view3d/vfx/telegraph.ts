import * as THREE from 'three';
import type { BodySnap, ProjectileSnap, Snapshot } from '../../core/sim/types';

interface Slot { ring: THREE.Mesh; fill: THREE.Mesh; lane: THREE.Mesh; tip: THREE.Mesh }

const RED = 0xff3b30;

/** Combat floor readouts: red filling ring + attack lane under winding-up enemies, projectiles and goo puddles. All pooled. */
export class CombatFloor {
  private readonly slots: Slot[] = [];
  private readonly shots: THREE.Mesh[] = [];
  private readonly puddles: THREE.Mesh[] = [];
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
        ring: flat(new THREE.Mesh(ringG, this.ringMat)), fill: flat(new THREE.Mesh(disc, this.fillMat)),
        lane: flat(new THREE.Mesh(lane, this.laneMat)), tip: flat(new THREE.Mesh(tip, this.ringMat)),
      });
    }
    const sph = new THREE.SphereGeometry(1, 16, 12);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(sph, new THREE.MeshStandardMaterial({ roughness: 0.25, emissive: 0x000000 }));
      m.visible = false; m.castShadow = true; scene.add(m); this.shots.push(m);
    }
    const cyl = new THREE.CylinderGeometry(1, 1, 0.04, 40);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(cyl, new THREE.MeshStandardMaterial({ color: 0x6b3fa0, roughness: 0.2, transparent: true, opacity: 0.8 }));
      m.visible = false; m.receiveShadow = true; m.layers.set(1); scene.add(m); this.puddles.push(m);
    }
  }

  update(snap: Snapshot, t: number): void {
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
      const col = p.deflected ? 0xffe066 : this.colorOf(p.def);
      mat.color.setHex(col); mat.emissive.setHex(p.deflected ? 0x6a5000 : 0x000000);
      m.position.set(p.x, 0.5 + 0.05 * Math.sin(t * 20 + i), p.z); m.scale.setScalar(p.r * (1.1 + 0.1 * Math.sin(t * 25)));
      m.visible = true;
    }
  }

  private zones(snap: Snapshot): void {
    let n = 0;
    for (const z of snap.zones) {
      if (z.life === Infinity || z.life === null || z.kind === 'frost' || z.kind === 'slick' || n >= this.puddles.length) continue; // frost + slick: vfx/skills
      const m = this.puddles[n++]!;
      m.position.set(z.x, 0.03, z.z); m.scale.set(z.r, 1, z.r); m.visible = true;
      (m.material as THREE.MeshStandardMaterial).opacity = Math.min(0.8, z.life * 1.6);
    }
    for (let i = n; i < this.puddles.length; i++) this.puddles[i]!.visible = false;
  }
}
