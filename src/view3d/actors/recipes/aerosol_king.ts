import * as THREE from 'three';
import type { Actor } from '../actor';
import { finish, startEnemy } from '../enemy/shared';

let geo: { body: THREE.SphereGeometry; hat: THREE.ConeGeometry; brim: THREE.TorusGeometry; arm: THREE.CapsuleGeometry; nozzle: THREE.CylinderGeometry; tip: THREE.SphereGeometry; patch: THREE.SphereGeometry; face: THREE.PlaneGeometry; foot: THREE.SphereGeometry } | undefined;
const G = () => (geo ??= {
  body: new THREE.SphereGeometry(1, 40, 28), hat: new THREE.ConeGeometry(0.5, 0.95, 28), brim: new THREE.TorusGeometry(0.5, 0.08, 10, 28),
  arm: new THREE.CapsuleGeometry(0.17, 0.5, 6, 14), nozzle: new THREE.CylinderGeometry(0.1, 0.13, 0.22, 16), tip: new THREE.SphereGeometry(0.1, 12, 8),
  patch: new THREE.SphereGeometry(0.2, 12, 8), face: new THREE.PlaneGeometry(1.2, 0.82), foot: new THREE.SphereGeometry(0.28, 14, 10),
});
let metal: THREE.MeshStandardMaterial | undefined;
let rust: THREE.MeshStandardMaterial | undefined;
let hatMat: THREE.MeshStandardMaterial | undefined;

/** Vua Bình Xịt: a big rusty paint-ball with a party-cone crown and a nozzle on each arm. Built for radius 1.3 (native 1.0). */
export function makeAerosolKing(color: string, radius = 1.3): Actor {
  const g = G();
  metal ??= new THREE.MeshStandardMaterial({ color: 0xc9cdd3, metalness: 0.7, roughness: 0.35 });
  rust ??= new THREE.MeshStandardMaterial({ color: 0x7a3d22, roughness: 0.6 });
  hatMat ??= new THREE.MeshStandardMaterial({ color: 0xf2b630, roughness: 0.45 });
  const r = startEnemy(color, radius, 1.0, g.face, [0, 1.02, 1.03], { brows: true, mouth: 'teeth' });
  r.add(g.body, r.mat, 0, 1.0, 0);
  for (const [x, y, z, s] of [[0.7, 1.5, 0.35, 1], [-0.8, 0.8, 0.3, 1.2], [0.5, 0.45, 0.78, 0.8], [-0.35, 1.7, -0.5, 1]] as const) {
    const p = r.add(g.patch, rust, x, y, z, false); p.scale.set(s, s * 0.45, s);
    p.lookAt(0, 1, 0); p.rotateX(Math.PI / 2);
  }
  const hat = r.add(g.hat, hatMat, 0, 2.38, -0.05, false);
  hat.rotation.x = -0.08;
  r.add(g.brim, hatMat, 0, 1.92, -0.05, false).rotation.x = Math.PI / 2;
  r.add(g.tip, metal, 0, 2.88, -0.09, false).scale.setScalar(0.9);
  for (const s of [-1, 1]) {
    const a = r.add(g.arm, r.mat, s * 1.05, 0.95, 0.35, false); a.rotation.z = s * 0.9; a.rotation.x = 0.6;
    const n = r.add(g.nozzle, metal, s * 1.48, 1.28, 0.7, false); n.rotation.z = -s * 0.9; n.rotation.x = 1.0;
    r.add(g.foot, r.mat, s * 0.55, 0.18, 0.55, false);
  }
  return finish(r, color);
}
