import * as THREE from 'three';
import { clamp } from '../util';

const N = 28;

/** Additive ribbon behind a fast hero. Ring buffer, no allocation per frame. */
export class Trail {
  readonly mesh: THREE.Mesh;
  private readonly px = new Float32Array(N);
  private readonly pz = new Float32Array(N);
  private readonly pl = new Float32Array(N);
  private count = 0;
  private readonly pos = new Float32Array(N * 6);
  private readonly a = new Float32Array(N * 2);
  private readonly geo = new THREE.BufferGeometry();

  constructor(color: number, scene: THREE.Scene) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.a, 1));
    const idx: number[] = [];
    for (let i = 0; i < N - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Color(color) } },
      vertexShader: 'attribute float alpha; varying float vA; void main(){ vA=alpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 color; varying float vA; void main(){ gl_FragColor=vec4(color*vA*1.6, vA); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(1);
    scene.add(this.mesh);
  }

  private push(x: number, z: number, life: number): void {
    this.px.copyWithin(1, 0, N - 1); this.pz.copyWithin(1, 0, N - 1); this.pl.copyWithin(1, 0, N - 1);
    this.px[0] = x; this.pz[0] = z; this.pl[0] = life;
    if (this.count < N) this.count++;
  }

  reset(): void { this.count = 0; this.a.fill(0); (this.geo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true; }

  update(x: number, z: number, speed: number, dt: number): void {
    if (speed > 4.5) this.push(x, z, 1);
    else if (this.count) this.push(this.px[0]!, this.pz[0]!, 0);
    for (let i = 0; i < this.count; i++) this.pl[i]! -= dt * 2.2;
    const last = Math.max(0, this.count - 1);
    for (let i = 0; i < N; i++) {
      const i0 = Math.min(i, last); const i1 = Math.min(i + 1, last);
      const ax = this.count ? this.px[i0]! : x; const az = this.count ? this.pz[i0]! : z;
      const bx = this.count ? this.px[i1]! : x; const bz = this.count ? this.pz[i1]! : z;
      let dx = ax - bx; let dz = az - bz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const w = 0.42 * (1 - i / N); const y = 0.45; const o = i * 6;
      this.pos[o] = ax - dz * w; this.pos[o + 1] = y; this.pos[o + 2] = az + dx * w;
      this.pos[o + 3] = ax + dz * w; this.pos[o + 4] = y; this.pos[o + 5] = az - dx * w;
      const al = i < this.count ? clamp(this.pl[i0]!, 0, 1) * (1 - i / N) * 0.85 : 0;
      this.a[i * 2] = al; this.a[i * 2 + 1] = al;
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true;
  }
}
