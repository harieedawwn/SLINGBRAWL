import * as THREE from 'three';
import type { Actor } from '../actor';
import { finish, startEnemy } from '../enemy/shared';

let geo: { base: THREE.SphereGeometry; mid: THREE.SphereGeometry; head: THREE.SphereGeometry; nose: THREE.ConeGeometry; arm: THREE.CapsuleGeometry; scarf: THREE.TorusGeometry; tail: THREE.BoxGeometry; hat: THREE.CylinderGeometry; brim: THREE.CylinderGeometry; face: THREE.PlaneGeometry; shell: THREE.IcosahedronGeometry; spike: THREE.ConeGeometry } | undefined;
const G = () => (geo ??= {
  base: new THREE.SphereGeometry(0.95, 36, 24), mid: new THREE.SphereGeometry(0.74, 32, 22), head: new THREE.SphereGeometry(0.52, 28, 20),
  nose: new THREE.ConeGeometry(0.09, 0.5, 14), arm: new THREE.CapsuleGeometry(0.07, 0.9, 5, 10), scarf: new THREE.TorusGeometry(0.5, 0.11, 10, 28),
  tail: new THREE.BoxGeometry(0.22, 0.6, 0.1), hat: new THREE.CylinderGeometry(0.34, 0.4, 0.5, 20), brim: new THREE.CylinderGeometry(0.62, 0.62, 0.07, 24),
  face: new THREE.PlaneGeometry(0.9, 0.62), shell: new THREE.IcosahedronGeometry(1.45, 1), spike: new THREE.ConeGeometry(0.12, 0.5, 8),
});
let carrot: THREE.MeshStandardMaterial | undefined; let scarfMat: THREE.MeshStandardMaterial | undefined; let stick: THREE.MeshStandardMaterial | undefined;
let concrete: THREE.MeshStandardMaterial | undefined; let iceMat: THREE.MeshPhysicalMaterial | undefined;

/** Người Tuyết Bê Tông: three stacked concrete-grey snow balls, scarf, hard hat, carrot nose. `userData.armor` is the ice shell the view shows while ice armor is up. Built for radius 1.35 (native 1.0 = base ball ~0.95). */
export function makeConcreteSnowman(color: string, radius = 1.35): Actor {
  const g = G();
  carrot ??= new THREE.MeshStandardMaterial({ color: 0xf08a2a, roughness: 0.5 });
  scarfMat ??= new THREE.MeshStandardMaterial({ color: 0x3f8fd8, roughness: 0.8 });
  stick ??= new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.9 });
  concrete ??= new THREE.MeshStandardMaterial({ color: 0x9a9fa6, roughness: 0.95 });
  iceMat ??= new THREE.MeshPhysicalMaterial({ color: 0xcdeeff, roughness: 0.12, transmission: 0.0, transparent: true, opacity: 0.5, clearcoat: 1, emissive: 0x3a8fb8, emissiveIntensity: 0.35 });
  const r = startEnemy(color, radius, 1.25, g.face, [0, 1.55, 0.46], { brows: true, mouth: 'grim' });
  r.add(g.base, r.mat, 0, 0.92, 0).scale.set(1.05, 0.9, 1.05);
  r.add(g.mid, r.mat, 0, 1.75, 0);
  r.add(g.head, r.mat, 0, 2.5, 0.02);
  const sc = r.add(g.scarf, scarfMat, 0, 2.08, 0.02, false); sc.rotation.x = Math.PI / 2; sc.scale.set(1.2, 1.2, 1);
  r.add(g.tail, scarfMat, 0.45, 1.8, 0.55, false).rotation.z = 0.2;
  const nose = r.add(g.nose, carrot, 0, 2.5, 0.62, false); nose.rotation.x = Math.PI / 2;
  r.add(g.brim, concrete, 0, 2.95, 0.02, false);
  r.add(g.hat, concrete, 0, 3.2, 0.02);
  for (const s of [-1, 1]) {
    const a = r.add(g.arm, stick, s * 1.05, 1.9, 0.05, false); a.rotation.z = -s * 1.1;
    const f = r.add(g.arm, stick, s * 1.5, 2.28, 0.05, false); f.scale.setScalar(0.5); f.rotation.z = s * 0.4;
  }
  // concrete lumps on the base
  for (const [x, y, z, sc2] of [[0.55, 0.5, 0.8, 0.8], [-0.7, 0.7, 0.62, 0.6], [0.1, 0.25, 0.95, 0.7]] as const) r.add(g.spike, concrete, x, y, z, false).scale.setScalar(sc2);
  // ice shell for the armor phase
  const shell = new THREE.Mesh(g.shell, iceMat); shell.position.y = 1.7; shell.scale.set(1.05, 1.4, 1.05); shell.visible = false; r.rig.tilt.add(shell);
  const a = finish(r, color);
  (a.root.userData as { armor?: THREE.Object3D }).armor = shell;
  return a;
}
