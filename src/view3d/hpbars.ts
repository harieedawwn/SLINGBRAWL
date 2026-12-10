import * as THREE from 'three';
import type { BodySnap } from '../core/sim/types';

const MAX = 64;
/** Spec size of the mini bar in CSS px. */
const W_PX = 32;
const H_PX = 4;
const LOW = new THREE.Color(0xe23a3a);
const HIGH = new THREE.Color(0xff9a3c);

/**
 * Mini HP bars over normal enemies: two InstancedMesh (dark 60% backing + fill), billboarded to the camera, drawn in one
 * call each. Shown when HP < 100%, when the aim preview runs through the enemy, and always for elites. Allocation-free per frame.
 */
export class HpBars {
  private readonly back: THREE.InstancedMesh;
  private readonly fill: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly c = new THREE.Color();

  constructor(scene: THREE.Scene, private readonly camera: THREE.Camera, private readonly isElite: (defId: string) => boolean) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = (o: number) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false });
    this.back = new THREE.InstancedMesh(geo, mat(0.6), MAX);
    this.fill = new THREE.InstancedMesh(geo, mat(1), MAX);
    this.back.setColorAt(0, this.c.set(0x10131c));
    this.fill.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    for (const o of [this.back, this.fill]) { o.frustumCulled = false; o.layers.set(1); o.count = 0; o.renderOrder = 20; scene.add(o); }
    this.back.renderOrder = 19;
    for (let i = 0; i < MAX; i++) this.back.setColorAt(i, this.c.set(0x10131c));
  }

  update(bodies: readonly BodySnap[], worldPerPx: number, aimHitId: number): void {
    const q = this.camera.quaternion;
    this.right.set(1, 0, 0).applyQuaternion(q);
    const w = W_PX * worldPerPx; const h = H_PX * worldPerPx;
    let n = 0;
    for (const b of bodies) {
      if (b.kind !== 'enemy' || n >= MAX) continue;
      const max = b.ai?.hpMax ?? b.hp;
      const pct = max > 0 ? Math.max(0, Math.min(1, b.hp / max)) : 0;
      if (!(pct < 1 || b.id === aimHitId || this.isElite(b.defId))) continue;
      this.p.set(b.x, b.r * 2 + 0.3, b.z);
      this.m.compose(this.p, q, this.s.set(w, h, 1));
      this.back.setMatrixAt(n, this.m);
      const fw = Math.max(w * pct, 1e-4);
      this.p.addScaledVector(this.right, -(w - fw) / 2);
      this.p.y += 0.0;
      this.m.compose(this.p, q, this.s.set(fw, h * 0.7, 1));
      this.fill.setMatrixAt(n, this.m);
      this.fill.setColorAt(n, this.c.copy(LOW).lerp(HIGH, pct));
      n++;
    }
    this.back.count = this.fill.count = n;
    this.back.instanceMatrix.needsUpdate = this.fill.instanceMatrix.needsUpdate = true;
    if (this.back.instanceColor) this.back.instanceColor.needsUpdate = true;
    if (this.fill.instanceColor) this.fill.instanceColor.needsUpdate = true;
  }
}
