import * as THREE from 'three';
import type { Actor } from '../actor';
import { finish, startEnemy } from '../enemy/shared';

let geo: { body: THREE.SphereGeometry; knot: THREE.SphereGeometry; pleat: THREE.CapsuleGeometry; steam: THREE.SphereGeometry; face: THREE.PlaneGeometry; paper: THREE.CylinderGeometry } | undefined;
const G = () => (geo ??= {
  body: new THREE.SphereGeometry(0.6, 36, 24), knot: new THREE.SphereGeometry(0.1, 12, 8), pleat: new THREE.CapsuleGeometry(0.03, 0.2, 4, 8),
  steam: new THREE.SphereGeometry(0.1, 12, 8), face: new THREE.PlaneGeometry(0.7, 0.48), paper: new THREE.CylinderGeometry(0.5, 0.44, 0.06, 28),
});
let steamMat: THREE.MeshStandardMaterial | undefined; let paperMat: THREE.MeshStandardMaterial | undefined;

/** Bánh Bao Hơi: soft round bun with a pleated knot on top, a paper liner and two steam puffs. Built for radius 0.6. */
export function makeBun(color: string, radius = 0.6): Actor {
  const g = G();
  steamMat ??= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.55 });
  paperMat ??= new THREE.MeshStandardMaterial({ color: 0xe9d9b0, roughness: 0.85 });
  const r = startEnemy(color, radius, 0.6, g.face, [0, 0.56, 0.5], { brows: true, mouth: 'grim' });
  r.add(g.body, r.mat, 0, 0.58, 0).scale.set(1.05, 0.88, 1.05);
  r.add(g.paper, paperMat, 0, 0.04, 0, false);
  r.add(g.knot, r.mat, 0, 1.06, 0, false);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const p = r.add(g.pleat, r.mat, Math.cos(a) * 0.17, 0.98, Math.sin(a) * 0.17, false);
    p.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
  }
  for (const [x, y, z, s] of [[0.2, 1.4, 0, 1], [-0.15, 1.7, 0.05, 0.75]] as const) r.add(g.steam, steamMat, x, y, z, false).scale.setScalar(s);
  return finish(r, color);
}
