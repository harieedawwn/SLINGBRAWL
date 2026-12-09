import * as THREE from 'three';
import { TAU, rand } from '../util';

interface Ring { m: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; t: number; life: number; size: number }
interface Splat { m: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>; t: number }

/** Pooled expanding floor rings and paint splats. */
export class Decals {
  private readonly rings: Ring[] = [];
  private readonly splats: Splat[] = [];

  constructor(scene: THREE.Scene, splatTex: THREE.Texture) {
    const rg = new THREE.RingGeometry(0.82, 1, 48);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.layers.set(1); scene.add(m);
      this.rings.push({ m, t: 1, life: 1, size: 1 });
    }
    const sg = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: splatTex, transparent: true, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -1 }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.layers.set(1); scene.add(m);
      this.splats.push({ m, t: 99 });
    }
  }

  ring(x: number, z: number, color: number, size = 2.2, life = 0.35): void {
    let r = this.rings[0]!;
    for (const c of this.rings) if (c.t >= c.life) { r = c; break; }
    r.t = 0; r.life = life; r.size = size; r.m.material.color.set(color); r.m.position.set(x, 0.05, z); r.m.visible = true;
  }

  splat(x: number, z: number, color: number, size = 1.8): void {
    let s = this.splats[0]!;
    for (const c of this.splats) if (c.t > s.t) s = c;
    s.t = 0; s.m.material.color.set(color); s.m.material.opacity = 0.92;
    s.m.position.set(x, 0.015, z); s.m.rotation.z = rand(0, TAU); s.m.scale.setScalar(size); s.m.visible = true;
  }

  clear(): void {
    for (const s of this.splats) { s.t = 99; s.m.visible = false; }
    for (const r of this.rings) { r.t = r.life; r.m.visible = false; }
  }

  update(dt: number, realDt: number): void {
    for (const r of this.rings) {
      if (r.t >= r.life) { r.m.visible = false; continue; }
      r.t += dt; const u = Math.min(1, r.t / r.life);
      r.m.scale.setScalar(0.2 + u * r.size); r.m.material.opacity = (1 - u) * 0.9;
    }
    for (const s of this.splats) {
      if (!s.m.visible) continue;
      s.t += dt;
      if (s.t > 7) { s.m.material.opacity -= realDt; if (s.m.material.opacity <= 0) s.m.visible = false; }
    }
  }
}
