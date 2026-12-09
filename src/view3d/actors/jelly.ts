import * as THREE from 'three';
import { clamp } from '../util';

interface Spring { a: number; v: number; ang: number }

/** Squash & stretch rig with 3 springs: velocity-axis stretch, impact squash along a normal, vertical pulse. */
export class Jelly {
  readonly pA = new THREE.Group(); readonly uA = new THREE.Group();
  readonly pB = new THREE.Group(); readonly uB = new THREE.Group();
  readonly vert = new THREE.Group(); readonly yaw = new THREE.Group(); readonly tilt = new THREE.Group();
  readonly st: Spring = { a: 1, v: 0, ang: 0 };
  readonly im: Spring = { a: 1, v: 0, ang: 0 };
  readonly vq: Spring = { a: 1, v: 0, ang: 0 };
  stTarget = 1;
  vqTarget = 1;

  constructor(parent: THREE.Object3D) {
    parent.add(this.pA); this.pA.add(this.uA); this.uA.add(this.pB); this.pB.add(this.uB);
    this.uB.add(this.vert); this.vert.add(this.yaw); this.yaw.add(this.tilt);
  }

  impact(nx: number, nz: number, amount: number): void { this.im.ang = Math.atan2(-nz, nx); this.im.v -= amount; }
  pulse(amount: number): void { this.vq.v += amount; }

  private spring(s: Spring, target: number, k: number, c: number, dt: number): void {
    s.v += ((target - s.a) * k - s.v * c) * dt;
    s.a = clamp(s.a + s.v * dt, 0.45, 1.8);
  }

  update(dt: number, axisAng?: number): void {
    if (dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.spring(this.st, this.stTarget, 260, 15, h);
      this.spring(this.im, 1, 330, 11, h);
      this.spring(this.vq, this.vqTarget, 300, 12, h);
    }
    if (axisAng !== undefined) this.st.ang = axisAng;
    this.apply(this.pA, this.uA, this.st);
    this.apply(this.pB, this.uB, this.im);
    const k = 1 / Math.sqrt(this.vq.a);
    this.vert.scale.set(k, this.vq.a, k);
  }

  private apply(p: THREE.Group, u: THREE.Group, s: Spring): void {
    p.rotation.y = s.ang; u.rotation.y = -s.ang;
    const k = 1 / Math.sqrt(s.a);
    p.scale.set(s.a, k, k);
  }
}
