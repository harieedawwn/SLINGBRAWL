import * as THREE from 'three';
import { lerp } from '../util';

export interface EmitOpts {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; size: number; size1?: number; color: number;
  g?: number; drag?: number; fade?: boolean;
}

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; size: number; size1: number; color: number; g: number; drag: number; fade: boolean; t: number }

/** Pooled instanced billboards with per-instance alpha. No allocation after construction. */
export class Particles {
  readonly mesh: THREE.InstancedMesh;
  private readonly pool: P[];
  private n = 0;
  private readonly alpha: THREE.InstancedBufferAttribute;
  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();

  constructor(texture: THREE.Texture, private readonly cap: number, blending: THREE.Blending, scene: THREE.Scene, private readonly camera: THREE.Camera) {
    const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, cap);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    this.mesh.geometry.setAttribute('iAlpha', this.alpha);
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float iAlpha; varying float vIA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIA = iAlpha;');
      sh.fragmentShader = 'varying float vIA;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a *= vIA;');
    };
    this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.count = 0;
    scene.add(this.mesh);
    this.pool = Array.from({ length: cap }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, size: 1, size1: 0, color: 0, g: 0, drag: 1.5, fade: true, t: 0 }));
  }

  emit(o: EmitOpts): void {
    // full: overwrite the oldest-ish slot (index 0)
    const p = this.n < this.cap ? this.pool[this.n++]! : this.pool[0]!;
    p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx; p.vy = o.vy; p.vz = o.vz;
    p.life = o.life; p.size = o.size; p.size1 = o.size1 ?? 0; p.color = o.color;
    p.g = o.g ?? 0; p.drag = o.drag ?? 1.5; p.fade = o.fade ?? true; p.t = 0;
  }

  clear(): void { this.n = 0; this.mesh.count = 0; }

  update(dt: number): void {
    const pool = this.pool;
    for (let i = this.n - 1; i >= 0; i--) {
      const p = pool[i]!;
      p.t += dt;
      if (p.t >= p.life) { // swap-remove
        const last = pool[this.n - 1]!; pool[this.n - 1] = p; pool[i] = last; this.n--; continue;
      }
      p.vy -= p.g * dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vz *= d; if (!p.g) p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; }
    }
    const q = this.camera.quaternion;
    for (let k = 0; k < this.n; k++) {
      const p = pool[k]!;
      const u = p.t / p.life; const sz = lerp(p.size, p.size1, u);
      this.m.compose(this.v.set(p.x, p.y, p.z), q, this.s.set(sz, sz, sz));
      this.mesh.setMatrixAt(k, this.m);
      this.mesh.setColorAt(k, this.c.set(p.color));
      this.alpha.setX(k, p.fade ? 1 - u * u : u > 0.75 ? (1 - u) * 4 : 1);
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.alpha.needsUpdate = true;
  }
}
