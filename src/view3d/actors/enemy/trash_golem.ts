import * as THREE from 'three';
import type { Actor } from '../actor';
import { dress } from '../../materials/proceduralTextures';
import { finish, startEnemy } from './shared';

let geo: { can: THREE.CylinderGeometry; rim: THREE.TorusGeometry; lid: THREE.CylinderGeometry; handle: THREE.TorusGeometry; face: THREE.PlaneGeometry; arm: THREE.CapsuleGeometry } | undefined;
const G = () => (geo ??= {
  can: new THREE.CylinderGeometry(0.62, 0.55, 1.05, 32), rim: new THREE.TorusGeometry(0.62, 0.05, 10, 32),
  lid: new THREE.CylinderGeometry(0.52, 0.52, 0.07, 28), handle: new THREE.TorusGeometry(0.1, 0.03, 8, 16),
  face: new THREE.PlaneGeometry(0.66, 0.46), arm: new THREE.CapsuleGeometry(0.12, 0.34, 6, 12),
});
let lidMat: THREE.MeshStandardMaterial | undefined;

/** Golem Nắp Thùng: grey bin body, and a round lid held in front as the shield (+z faces the target). Built for radius 0.66. */
export function makeTrashGolem(color: string, radius = 0.66): Actor {
  const g = G();
  lidMat ??= dress(new THREE.MeshStandardMaterial({ color: 0xc9cdd3 }), 'metal', { metalness: 0.7 });
  const r = startEnemy(color, radius, 0.66, g.face, [0, 0.9, 0.6], { brows: true, mouth: 'bar' });
  dress(r.mat, 'metal'); r.mat.clearcoat = 0.3; // brushed bin (kit: Golem Nắp Thùng)
  r.add(g.can, r.mat, 0, 0.55, 0);
  const rim = r.add(g.rim, r.mat, 0, 1.08, 0, false); rim.rotation.x = Math.PI / 2;
  // shield lid: a standing disc just in front of the face, tilted slightly back like a held shield
  const lid = r.add(g.lid, lidMat, 0, 0.4, 0.74); lid.rotation.x = Math.PI / 2; lid.scale.set(0.82, 1, 0.82);
  r.add(g.handle, lidMat, 0, 0.4, 0.8, false);
  for (const s of [-1, 1]) { const a = r.add(g.arm, r.mat, s * 0.62, 0.55, 0.28, false); a.rotation.z = s * 0.35; a.rotation.x = 0.5; }
  return finish(r, color);
}
