import * as THREE from 'three';
import type { Actor } from '../actor';
import { finish, startEnemy } from '../enemy/shared';

let geo: { body: THREE.CapsuleGeometry; shoulder: THREE.SphereGeometry; neck: THREE.CylinderGeometry; tip: THREE.ConeGeometry; label: THREE.CylinderGeometry; drip: THREE.CapsuleGeometry; face: THREE.PlaneGeometry } | undefined;
const G = () => (geo ??= {
  body: new THREE.CapsuleGeometry(0.4, 0.52, 8, 24), shoulder: new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  neck: new THREE.CylinderGeometry(0.15, 0.2, 0.16, 16), tip: new THREE.ConeGeometry(0.13, 0.32, 16),
  label: new THREE.CylinderGeometry(0.405, 0.405, 0.2, 24, 1, true), drip: new THREE.CapsuleGeometry(0.06, 0.14, 4, 10), face: new THREE.PlaneGeometry(0.62, 0.44),
});
let green: THREE.MeshStandardMaterial | undefined; let label: THREE.MeshStandardMaterial | undefined;

/** Chai Tương Ớt: squeezy red sauce bottle with a green nozzle cap, a cream label band and a few drips. Built for radius 0.5. */
export function makeSauceBottle(color: string, radius = 0.5): Actor {
  const g = G();
  green ??= new THREE.MeshStandardMaterial({ color: 0x4fae3a, roughness: 0.45 });
  label ??= new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.7, side: THREE.DoubleSide });
  const r = startEnemy(color, radius, 0.5, g.face, [0, 0.62, 0.4], { brows: true, mouth: 'teeth' });
  r.add(g.body, r.mat, 0, 0.6, 0);
  r.add(g.shoulder, r.mat, 0, 1.0, 0).scale.set(1.12, 0.9, 1.12);
  r.add(g.neck, green, 0, 1.3, 0, false);
  r.add(g.tip, green, 0, 1.52, 0, false);
  r.add(g.label, label, 0, 0.32, 0, false);
  for (const [x, z, s] of [[0.3, 0.3, 1], [-0.28, 0.34, 0.7], [0.08, -0.42, 1.2]] as const) r.add(g.drip, r.mat, x, 0.1, z, false).scale.set(1, s, 1);
  return finish(r, color);
}
