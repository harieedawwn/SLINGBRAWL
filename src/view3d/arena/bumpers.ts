import * as THREE from 'three';
import type { Bumper } from '../../core/sim';
import { clamp, cnv, tex } from '../util';
import type { BumperView } from './types';

let tyreMat: THREE.MeshStandardMaterial | undefined;
function tyreMaterial(): THREE.MeshStandardMaterial {
  if (tyreMat) return tyreMat;
  const [c, g] = cnv(256, 64);
  g.fillStyle = '#e9b524'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(120,80,0,.35)';
  for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 6, 64);
  tyreMat = new THREE.MeshStandardMaterial({ map: tex(c, true, [6, 1]), roughness: 0.75, color: 0xfff2c8 });
  return tyreMat;
}
const innerMat = new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 0.9 });

function tyreStack(r: number): THREE.Group {
  const wob = new THREE.Group();
  const k = r / 0.72;
  for (let i = 0; i < 2; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.5 * k, 0.24 * k, 14, 28), tyreMaterial());
    t.rotation.x = Math.PI / 2; t.position.y = (0.24 + i * 0.44) * k; t.rotation.z = i * 0.4;
    t.castShadow = t.receiveShadow = true; wob.add(t);
  }
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * k, 0.3 * k, 0.05, 16), innerMat);
  hole.position.y = 0.66 * k; wob.add(hole);
  return wob;
}

/** Upright tyre half sunk into the floor on the wall line: an arch that sticks into the court. */
function halfTyre(r: number): THREE.Group {
  const wob = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(r * 0.66, r * 0.34, 16, 40, Math.PI), tyreMaterial());
  t.rotation.y = Math.PI / 2; t.scale.set(1, 1, 1.25); t.castShadow = t.receiveShadow = true; wob.add(t);
  const hub = new THREE.Mesh(new THREE.CircleGeometry(r * 0.34, 24, 0, Math.PI), innerMat);
  hub.rotation.y = Math.PI / 2; wob.add(hub);
  return wob;
}

function hydrant(r: number): THREE.Group {
  const wob = new THREE.Group();
  const red = new THREE.MeshPhysicalMaterial({ color: 0xe0453a, roughness: 0.45, clearcoat: 0.5 });
  const cap = new THREE.MeshPhysicalMaterial({ color: 0xf3c234, roughness: 0.45, clearcoat: 0.5 });
  const k = r / 0.45;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number, rz = 0, x = 0): void => {
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x * k, y * k, 0); mesh.rotation.z = rz; mesh.scale.setScalar(k); mesh.castShadow = true; wob.add(mesh);
  };
  add(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 24), red, 0.06);
  add(new THREE.CylinderGeometry(0.3, 0.33, 0.78, 24), red, 0.5);
  add(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), cap, 0.86);
  add(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cap, 0.9);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12), cap, 1.22);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 14), cap, 0.56, Math.PI / 2, s * 0.36);
  return wob;
}

/** Prop builders by bumper kind. Biome folders add theirs here (one registry line each). */
export const BUMPER_PROPS: Record<string, (b: Bumper) => THREE.Group> = {
  hydrant: (b) => hydrant(b.r),
  half_tyre: (b) => halfTyre(b.r),
};

/** One prop per bumper from biomes.json, placed on its collision circle. */
export function buildBumpers(list: Bumper[], parent: THREE.Object3D): BumperView[] {
  return list.map((b) => {
    const grp = new THREE.Group();
    const view = (BUMPER_PROPS[b.kind] ?? ((o: Bumper) => tyreStack(o.r)))(b);
    grp.add(view); grp.position.set(b.x, 0, b.z); parent.add(grp);
    return { x: b.x, z: b.z, r: b.r, kind: b.kind, view, s: 1, sv: 0 };
  });
}

export function hitBumper(v: BumperView, speed: number): void { v.sv -= clamp(speed / 10, 0.2, 1.2) * 6; }

export function updateBumper(v: BumperView, dt: number): void {
  const h = Math.min(dt, 1 / 30);
  v.sv += ((1 - v.s) * 280 - v.sv * 10) * h;
  v.s += v.sv * h;
  v.view.scale.set(2 - v.s, v.s, 2 - v.s);
}
