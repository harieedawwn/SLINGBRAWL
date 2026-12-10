import * as THREE from 'three';
import type { CosmeticDef, GameData } from '../../../data/schema';
import type { EventBus } from '../../../core/events';
import { fabric, vinyl } from '../../materials';
import type { Actor } from '../actor';
import type { Trail } from '../../vfx/trail';
import type { Particles } from '../../vfx/particles';

/** What the player wears: one id per slot ('' = nothing). */
export type Equipped = Record<'hat' | 'trail' | 'impact', string>;
export const NO_COSMETICS: Equipped = { hat: '', trail: '', impact: '' };

const RAINBOW = [0xff5f6d, 0xffc53a, 0x7fcf6a, 0x3fd6d2, 0x6a8bff, 0xc07bff];
const colorOf = (def: CosmeticDef, k = 'color'): number => new THREE.Color(String(def.params[k] ?? '#ffffff')).getHex();

/** One hat, unit-sized: base on y = 0, about 0.5 high, 1 wide. The caller scales and seats it on the head. */
function buildHat(def: CosmeticDef): THREE.Group {
  const g = new THREE.Group();
  const c = colorOf(def);
  const cloth = fabric(c); const hard = vinyl(c, { roughness: 0.35, clearcoat: 0.8 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
  };
  switch (String(def.params.kind)) {
    case 'cone': add(new THREE.ConeGeometry(0.5, 0.45, 32), cloth, 0, 0.22); break;
    case 'beret': add(new THREE.SphereGeometry(0.5, 32, 20), cloth, 0, 0.06, 0, 1.05, 0.34, 1.05); add(new THREE.SphereGeometry(0.06, 12, 10), cloth, 0, 0.22); break;
    case 'bow': {
      for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.2, 20, 14), cloth, s * 0.2, 0.12, 0, 1.2, 0.8, 0.45).rotation.z = s * 0.35;
      add(new THREE.SphereGeometry(0.1, 16, 12), hard, 0, 0.1); break;
    }
    case 'brim': add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 36), cloth, 0, 0.02); add(new THREE.CylinderGeometry(0.3, 0.36, 0.28, 28), cloth, 0, 0.17); add(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 28), hard, 0, 0.07); break;
    case 'wizard': add(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 36), cloth, 0, 0.02); add(new THREE.ConeGeometry(0.34, 0.72, 28), cloth, 0, 0.4).rotation.z = 0.12; add(new THREE.TorusGeometry(0.34, 0.03, 8, 28), hard, 0, 0.07).rotation.x = Math.PI / 2; break;
    case 'crown': {
      add(new THREE.CylinderGeometry(0.4, 0.42, 0.18, 28), hard, 0, 0.09);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(new THREE.ConeGeometry(0.08, 0.2, 10), hard, Math.cos(a) * 0.38, 0.26, Math.sin(a) * 0.38); }
      break;
    }
    case 'chef': add(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 28), cloth, 0, 0.09); add(new THREE.SphereGeometry(0.4, 28, 18), cloth, 0, 0.36, 0, 1, 0.8, 1); break;
    default: add(new THREE.CylinderGeometry(0.28, 0.32, 0.5, 24), hard, 0, 0.25); add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24), hard, 0, 0.03);
  }
  return g;
}

interface Seat { top: number; cx: number; cz: number; w: number }
const seats = new WeakMap<Actor, Seat>();
const hats = new WeakMap<Actor, THREE.Group>();

function seatOf(a: Actor): Seat {
  let s = seats.get(a);
  if (!s) {
    const own = new THREE.Box3();
    a.rig.tilt.updateWorldMatrix(true, true);
    own.setFromObject(a.rig.tilt);
    const v = own.getSize(new THREE.Vector3()); const c = own.getCenter(new THREE.Vector3());
    s = { top: own.max.y, cx: c.x, cz: c.z, w: Math.min(v.x, v.z) };
    seats.set(a, s);
  }
  return s;
}

/** Put the equipped hat on a hero actor (replaces the previous one). Sits on top of the measured model, so it fits any species. */
export function wearHat(a: Actor, def: CosmeticDef | undefined): void {
  const old = hats.get(a);
  if (old) { a.rig.tilt.remove(old); hats.delete(a); }
  if (!def) return;
  const s = seatOf(a);
  const h = buildHat(def);
  const k = Math.max(0.5, s.w * 0.62);
  h.scale.setScalar(k); h.position.set(s.cx, s.top - 0.2 * k, s.cz); h.rotation.set(-0.1, 0, 0.05);
  a.rig.tilt.add(h); hats.set(a, h);
}

export function setTrailColor(t: Trail, hex: number): void {
  ((t.mesh.material as THREE.ShaderMaterial).uniforms.color!.value as THREE.Color).set(hex);
}

/** Look-up helper for the equipped slots. */
export function defOf(data: GameData, id: string): CosmeticDef | undefined { return id ? data.cosmetics.find((c) => c.id === id) : undefined; }

/** Extra sparks on every hit, in the colour (or rainbow) of the equipped impact effect. Returns an unbind function. */
export function bindImpact(bus: EventBus, fx: { add: Particles; norm: Particles }, get: () => CosmeticDef | undefined): () => void {
  return bus.on('enemyHit', (e) => {
    const d = get(); if (!d) return;
    const n = Number(d.params.count ?? 10); const sp = Number(d.params.speed ?? 6); const base = colorOf(d); const rb = d.params.rainbow === true;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + e.x; const v = sp * (0.5 + ((i * 7) % 5) / 8);
      fx.add.emit({ x: e.x, y: 0.6, z: e.z, vx: Math.cos(a) * v, vy: 1.5 + (i % 3), vz: Math.sin(a) * v, life: 0.5, size: 0.22, size1: 0.05, color: rb ? RAINBOW[i % RAINBOW.length]! : base, g: 5, drag: 2.5 });
    }
  });
}
