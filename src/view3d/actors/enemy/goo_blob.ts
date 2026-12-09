import * as THREE from 'three';
import type { Actor } from '../actor';
import { finish, startEnemy } from './shared';

let geo: { body: THREE.SphereGeometry; drip: THREE.CapsuleGeometry; face: THREE.PlaneGeometry; puddle: THREE.CylinderGeometry; bubble: THREE.SphereGeometry } | undefined;
const G = () => (geo ??= {
  body: new THREE.SphereGeometry(0.62, 36, 24), drip: new THREE.CapsuleGeometry(0.07, 0.16, 4, 10), face: new THREE.PlaneGeometry(0.72, 0.5),
  puddle: new THREE.CylinderGeometry(0.78, 0.84, 0.05, 36), bubble: new THREE.SphereGeometry(0.11, 14, 10),
});

/** Bùn Nhựa: squat glossy blob with a puddle skirt, a few bubbles and a spitting grimace. Built for radius 0.62. */
export function makeGooBlob(color: string, radius = 0.62): Actor {
  const g = G();
  const r = startEnemy(color, radius, 0.62, g.face, [0, 0.52, 0.5], { brows: true, mouth: 'grim' });
  const body = r.add(g.body, r.mat, 0, 0.5, 0); body.scale.set(1.05, 0.82, 1.05);
  r.add(g.puddle, r.mat, 0, 0.025, 0, false).receiveShadow = true;
  for (const [x, z, s] of [[0.5, 0.3, 1], [-0.45, 0.4, 0.8], [0.1, -0.55, 1.1]] as const) r.add(g.drip, r.mat, x, 0.22, z, false).scale.set(1, s, 1);
  for (const [x, y, z, s] of [[-0.3, 0.98, -0.1, 1], [0.28, 1.0, 0.05, 0.7], [0.05, 1.08, -0.25, 0.5]] as const) r.add(g.bubble, r.mat, x, y, z, false).scale.setScalar(s);
  return finish(r, color);
}
