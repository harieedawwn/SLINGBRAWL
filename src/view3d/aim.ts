import * as THREE from 'three';
import type { Bumper } from '../core/sim';
import type { BodySnap } from '../core/sim/types';
import { clamp, lerp } from './util';

const DOTS = 40;
const STEP = 0.05;
const DOT_GAP = 0.42;
export const RING_ALLY = 0x2ec5c4;
export const RING_ENEMY = 0xff4d5e;
export const RING_INTERRUPT = 0xffc53a;

export interface AimInput {
  hero: BodySnap; dirX: number; dirZ: number; power: number; length: number;
  arena: { w: number; d: number }; bumpers: readonly Bumper[]; bodies: readonly BodySnap[];
  /** True when that enemy is in wind-up (gold ring = interrupt). Always false until P03. */
  isWindup(id: number): boolean;
  /** Overdraft: the shot costs HP, so the band, dots and arc turn deep red. */
  debt?: boolean;
}

const DEBT = 0xa3101f;
const DEBT_DOT = 0xff6a6a;

/** Aim visuals: dashed trajectory with one bounce, target ring, slingshot band + handle, power arc. Allocation-free per frame. */
export class AimView {
  private readonly dots: THREE.InstancedMesh;
  private readonly target: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly band: THREE.Mesh;
  private readonly handle: THREE.Mesh;
  private readonly arc: THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial>;
  readonly sel: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly dir = new THREE.Vector3();
  /** Body the last preview ray ended on (0 = none); the HP bars show it. */
  hitId = 0;

  constructor(scene: THREE.Scene) {
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false }), DOTS);
    this.dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DOTS * 3), 3);
    this.dots.frustumCulled = false; this.dots.layers.set(1); this.dots.count = 0; scene.add(this.dots);
    this.target = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 40), new THREE.MeshBasicMaterial({ color: RING_ALLY, transparent: true, depthWrite: false, toneMapped: false }));
    this.target.rotation.x = -Math.PI / 2; this.target.layers.set(1); this.target.visible = false; scene.add(this.target);
    this.band = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x40e6dc, toneMapped: false, transparent: true, opacity: 0.9 }));
    this.band.layers.set(1); this.band.visible = false; scene.add(this.band);
    this.handle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), new THREE.MeshBasicMaterial({ color: 0x9ffff6, toneMapped: false }));
    this.handle.layers.set(1); this.handle.visible = false; scene.add(this.handle);
    this.arc = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.94, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { power: { value: 0 }, color: { value: new THREE.Color(0x40e6dc) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float power; uniform vec3 color; varying vec2 vP;
        void main(){ float a = atan(-vP.x, vP.y); if (a < 0.0) a += 6.2831853; if (a > power * 6.2831853) discard; gl_FragColor = vec4(color, 0.95); }`,
    }));
    this.arc.rotation.x = -Math.PI / 2; this.arc.layers.set(1); this.arc.visible = false; scene.add(this.arc);
    this.sel = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.84, 48), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
    this.sel.rotation.x = -Math.PI / 2; this.sel.layers.set(1); scene.add(this.sel);
  }

  hide(): void { this.band.visible = this.handle.visible = this.arc.visible = this.target.visible = false; this.dots.count = 0; this.hitId = 0; }

  draw(a: AimInput, time: number): void {
    const h = a.hero;
    this.band.visible = this.handle.visible = this.arc.visible = true;
    let x = h.x; let z = h.z; let dx = a.dirX; let dz = a.dirZ;
    const hx = a.arena.w / 2 - h.r; const hz = a.arena.d / 2 - h.r;
    let s = 0; let acc = DOT_GAP * 0.6; let k = 0; let bounces = 0;
    let hit: BodySnap | undefined;
    while (s < a.length && k < DOTS) {
      x += dx * STEP; z += dz * STEP; s += STEP; acc += STEP;
      let bounced = false;
      if (x < -hx || x > hx) { x = clamp(x, -hx, hx); dx = -dx; bounced = true; }
      if (z < -hz || z > hz) { z = clamp(z, -hz, hz); dz = -dz; bounced = true; }
      for (const b of a.bumpers) {
        const ex = x - b.x; const ez = z - b.z; const min = h.r + b.r; const d2 = ex * ex + ez * ez;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 1; const nx = ex / d; const nz = ez / d; const vn = dx * nx + dz * nz;
        if (vn < 0) { dx -= 2 * vn * nx; dz -= 2 * vn * nz; bounced = true; }
        x = b.x + nx * min; z = b.z + nz * min;
      }
      if (bounced) { bounces++; if (bounces > 1) break; }
      for (const o of a.bodies) {
        if (o.id === h.id) continue;
        const ex = o.x - x; const ez = o.z - z; const min = h.r + o.r;
        if (ex * ex + ez * ez < min * min) { hit = o; break; }
      }
      if (hit) break;
      if (acc >= DOT_GAP) {
        acc = 0;
        const u = k / DOTS; const dim = bounces > 0 ? 0.5 : 1;
        this.m.compose(this.v.set(x, 0.035, z), this.q, this.s.setScalar((1.15 - u * 0.5) * (bounces ? 0.85 : 1)));
        this.dots.setMatrixAt(k, this.m);
        this.dots.setColorAt(k, this.c.set(a.debt ? DEBT_DOT : 0xfff3c4).multiplyScalar((1 - u * 0.45) * dim));
        k++;
      }
    }
    this.dots.count = k;
    this.hitId = hit && hit.kind !== 'hero' ? hit.id : 0;
    this.dots.instanceMatrix.needsUpdate = true;
    if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;

    this.target.visible = !!hit;
    if (hit) {
      const col = hit.kind === 'hero' ? RING_ALLY : a.isWindup(hit.id) ? RING_INTERRUPT : RING_ENEMY;
      this.target.material.color.set(col);
      this.target.position.set(hit.x, 0.04, hit.z);
      this.target.scale.setScalar((hit.r / 0.66) * (1 + 0.08 * Math.sin(time * 12)));
    }
    const pull = 0.6 + a.power * 1.6;
    const px = h.x - a.dirX * pull; const pz = h.z - a.dirZ * pull;
    this.handle.position.set(px, 0.55, pz);
    this.band.position.set((h.x + px) / 2, 0.55, (h.z + pz) / 2);
    this.band.scale.set(1 - a.power * 0.45, pull, 1 - a.power * 0.45);
    this.band.quaternion.setFromUnitVectors(this.up, this.dir.set(-a.dirX, 0, -a.dirZ));
    this.arc.position.set(h.x, 0.03, h.z);
    this.arc.material.uniforms.power!.value = a.power;
    const arcCol = this.arc.material.uniforms.color!.value as THREE.Color;
    if (a.debt) arcCol.set(DEBT); else arcCol.setHSL(lerp(0.49, 0.06, a.power), 0.95, 0.6);
    (this.band.material as THREE.MeshBasicMaterial).color.set(a.debt ? DEBT : 0x40e6dc);
    (this.handle.material as THREE.MeshBasicMaterial).color.set(a.debt ? 0xff4a5a : 0x9ff7ef);
  }
}
