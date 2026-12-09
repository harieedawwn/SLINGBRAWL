import * as THREE from 'three';
import type { Actor } from '../actor';
import { finish, startEnemy } from './shared';

let geo: { body: THREE.CapsuleGeometry; band: THREE.CylinderGeometry; cap: THREE.CylinderGeometry; fuse: THREE.CylinderGeometry; spark: THREE.SphereGeometry; face: THREE.PlaneGeometry } | undefined;
const G = () => (geo ??= {
  body: new THREE.CapsuleGeometry(0.34, 0.5, 8, 24), band: new THREE.CylinderGeometry(0.355, 0.355, 0.1, 24),
  cap: new THREE.CylinderGeometry(0.1, 0.12, 0.1, 14), fuse: new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), spark: new THREE.SphereGeometry(0.07, 10, 8),
  face: new THREE.PlaneGeometry(0.5, 0.36),
});
let gold: THREE.MeshStandardMaterial | undefined; let sparkMat: THREE.MeshBasicMaterial | undefined; let black: THREE.MeshStandardMaterial | undefined;

/** Pháo Chạy: little red firecracker with gold bands and a sparking fuse. Built for radius 0.45. */
export function makeFirecracker(color: string, radius = 0.45): Actor {
  const g = G();
  gold ??= new THREE.MeshStandardMaterial({ color: 0xf4c431, roughness: 0.4, metalness: 0.3 });
  black ??= new THREE.MeshStandardMaterial({ color: 0x2a1c16, roughness: 0.8 });
  sparkMat ??= new THREE.MeshBasicMaterial({ color: 0xffd060, toneMapped: false });
  const r = startEnemy(color, radius, 0.45, g.face, [0, 0.62, 0.34], { brows: true, mouth: 'teeth' });
  r.add(g.body, r.mat, 0, 0.6, 0);
  r.add(g.band, gold, 0, 0.32, 0, false); r.add(g.band, gold, 0, 0.92, 0, false);
  r.add(g.cap, black, 0, 1.2, 0, false);
  const f = r.add(g.fuse, black, 0.03, 1.37, 0, false); f.rotation.z = -0.3;
  const sp = r.add(g.spark, sparkMat, 0.11, 1.52, 0, false); sp.name = 'spark';
  return finish(r, color);
}
