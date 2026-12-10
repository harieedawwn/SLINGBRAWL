import * as THREE from 'three';
import type { Actor } from '../actor';
import { dress } from '../../materials/proceduralTextures';
import { finish, startEnemy } from '../enemy/shared';

let geo: { pan: THREE.CylinderGeometry; rim: THREE.TorusGeometry; oil: THREE.CircleGeometry; handle: THREE.CapsuleGeometry; hole: THREE.TorusGeometry; face: THREE.PlaneGeometry; foot: THREE.SphereGeometry; bubble: THREE.SphereGeometry } | undefined;
const G = () => (geo ??= {
  pan: new THREE.CylinderGeometry(1.0, 0.86, 0.34, 40), rim: new THREE.TorusGeometry(1.0, 0.07, 12, 40), oil: new THREE.CircleGeometry(0.93, 40),
  handle: new THREE.CapsuleGeometry(0.1, 0.9, 6, 14), hole: new THREE.TorusGeometry(0.09, 0.03, 8, 14), face: new THREE.PlaneGeometry(1.2, 0.84),
  foot: new THREE.SphereGeometry(0.22, 14, 10), bubble: new THREE.SphereGeometry(0.07, 10, 8),
});
let oilMat: THREE.MeshStandardMaterial | undefined; let ember: THREE.MeshBasicMaterial | undefined;

/** Vua Chảo: cast-iron pan tilted back towards the camera, hot oil and a grumpy face on the cooking surface, handle behind. Built for radius 1.4 (native 1.0). */
export function makeGiantPan(color: string, radius = 1.4): Actor {
  const g = G();
  oilMat ??= new THREE.MeshStandardMaterial({ color: 0x8a4a14, roughness: 0.15, metalness: 0.2, emissive: 0x7a2a08, emissiveIntensity: 0.55 });
  ember ??= new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false });
  const r = startEnemy(color, radius, 1.0, g.face, [0, 0.9, 0.2], { brows: true, mouth: 'teeth' });
  dress(r.mat, 'metal', { metalness: 0.55 }); r.mat.clearcoat = 0.25; // cast iron (kit: Vua Chảo)
  const P = new THREE.Group(); P.position.y = 0.95; P.rotation.x = 0.55; r.rig.tilt.add(P);
  const put = (m: THREE.Mesh, x: number, y: number, z: number, shadow = true): THREE.Mesh => { m.position.set(x, y, z); m.castShadow = shadow; P.add(m); return m; };
  put(new THREE.Mesh(g.pan, r.mat), 0, 0, 0);
  const rim = put(new THREE.Mesh(g.rim, r.mat), 0, 0.17, 0, false); rim.rotation.x = Math.PI / 2;
  const oil = put(new THREE.Mesh(g.oil, oilMat), 0, 0.175, 0, false); oil.rotation.x = -Math.PI / 2;
  const h = put(new THREE.Mesh(g.handle, r.mat), 0, 0.05, -1.55); h.rotation.x = Math.PI / 2;
  put(new THREE.Mesh(g.hole, r.mat), 0, 0.05, -2.05, false).rotation.x = Math.PI / 2;
  for (const [x, z, s] of [[0.55, 0.35, 1], [-0.62, 0.1, 0.7], [0.3, -0.55, 0.85], [-0.2, 0.62, 0.6]] as const) put(new THREE.Mesh(g.bubble, ember), x, 0.2, z, false).scale.setScalar(s);
  // the face lies on the cooking surface
  const fm = r.rig.tilt.children.find((o) => (o as THREE.Mesh).geometry === g.face) as THREE.Mesh | undefined;
  if (fm) { r.rig.tilt.remove(fm); fm.position.set(0, 0.19, 0.0); fm.rotation.set(-Math.PI / 2, 0, 0); fm.scale.setScalar(1.15); P.add(fm); }
  for (const s of [-1, 1]) r.add(g.foot, r.mat, s * 0.55, 0.2, 0.6, false);
  return finish(r, color);
}
