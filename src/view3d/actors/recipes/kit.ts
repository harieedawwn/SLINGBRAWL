import { bodySegments } from '../../quality';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Geometry kit for Mochi-Orb heroes. Every part is painted with vertex colours and merged into one
 * mesh per material ("bucket"), so a hero costs ~5 draw calls no matter how many ears, toes or straps it has.
 */
/** skin (fur/ceramic body), cloth (knit), twill (smooth cotton/leather), hard (glossy plastic), metal (brushed). */
export type Bucket = 'skin' | 'cloth' | 'twill' | 'hard' | 'metal';
export type Paint = THREE.ColorRepresentation | ((p: THREE.Vector3, c: THREE.Color) => void);

const tmpP = new THREE.Vector3();
const tmpC = new THREE.Color();

export class Kit {
  private parts: Record<Bucket, THREE.BufferGeometry[]> = { skin: [], cloth: [], twill: [], hard: [], metal: [] };
  /** World boxes of tagged parts (ears, hat shells...), for fit tests. */
  readonly tags = new Map<string, THREE.Box3[]>();

  /** Transform `g` by `m`, paint it, and queue it in a bucket. `tag` records the part's box. */
  add(bucket: Bucket, g: THREE.BufferGeometry, paint: Paint, m?: THREE.Matrix4, tag?: string): this {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    sphericalUv(geo);
    if (m) geo.applyMatrix4(m);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (tag) {
      geo.computeBoundingBox();
      const list = this.tags.get(tag) ?? []; list.push(geo.boundingBox!.clone()); this.tags.set(tag, list);
    }
    const p = geo.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    if (typeof paint !== 'function') tmpC.set(paint);
    for (let i = 0; i < p.count; i++) {
      if (typeof paint === 'function') { tmpP.fromBufferAttribute(p, i); tmpC.setRGB(1, 1, 1); paint(tmpP, tmpC); }
      col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts[bucket].push(geo);
    return this;
  }

  build(): Record<Bucket, THREE.BufferGeometry | null> {
    const out = { skin: null, cloth: null, twill: null, hard: null, metal: null } as Record<Bucket, THREE.BufferGeometry | null>;
    for (const b of Object.keys(this.parts) as Bucket[]) {
      const list = this.parts[b];
      if (list.length) out[b] = mergeGeometries(list, false);
      for (const g of list) g.dispose();
    }
    return out;
  }
}

/**
 * UVs for the procedural surface maps: a spherical projection around the part's own centre,
 * taken before the part is placed, so knit ribs and fur grain follow each part. Seam triangles
 * are unwrapped (textures repeat), so no streak runs down the back.
 */
function sphericalUv(geo: THREE.BufferGeometry): void {
  const p = geo.attributes.position as THREE.BufferAttribute;
  geo.computeBoundingBox();
  const c = geo.boundingBox!.getCenter(new THREE.Vector3());
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - c.x; const y = p.getY(i) - c.y; const z = p.getZ(i) - c.z;
    const r = Math.hypot(x, y, z) || 1;
    uv[i * 2] = 0.5 + Math.atan2(x, z) / (Math.PI * 2);
    uv[i * 2 + 1] = 1 - Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI;
  }
  for (let t = 0; t + 2 < p.count; t += 3) {
    const a = uv[t * 2]!; const b = uv[t * 2 + 2]!; const d = uv[t * 2 + 4]!;
    if (Math.max(a, b, d) - Math.min(a, b, d) > 0.5) for (let k = 0; k < 3; k++) { const j = (t + k) * 2; if (uv[j]! < 0.5) uv[j] = uv[j]! + 1; }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---------- primitives (unit sizes, shaped by the matrix) ----------
const cache = new Map<string, THREE.BufferGeometry>();
const once = (k: string, f: () => THREE.BufferGeometry): THREE.BufferGeometry => {
  let g = cache.get(k);
  if (!g) { g = f(); cache.set(k, g); }
  return g;
};
export const sph = (want = 18): THREE.BufferGeometry => {
  const seg = Math.min(want, bodySegments()[0]); // preset cap: 16 wide on phones, 20 on desktop
  return once(`s${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.7))));
};
/** Half sphere, open side down (y >= 0). */
export const dome = (seg = 32): THREE.BufferGeometry => once(`d${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg / 2), 0, Math.PI * 2, 0, Math.PI / 2));
/** Cone, base at y=0, tip at y=1. */
export const cone = (seg = 16): THREE.BufferGeometry => once(`c${seg}`, () => new THREE.ConeGeometry(1, 1, seg, 3).translate(0, 0.5, 0));
/** Cylinder of height 1 centred on the origin, axis y. */
export const cyl = (seg = 18): THREE.BufferGeometry => once(`y${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg));
export const torus = (tube: number, arc = Math.PI * 2, seg = 40): THREE.BufferGeometry =>
  once(`t${tube}_${arc.toFixed(3)}_${seg}`, () => new THREE.TorusGeometry(1, tube, 10, seg, arc));
export const tube = (pts: [number, number, number][], r: number, taper = 0): THREE.BufferGeometry => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const g = new THREE.TubeGeometry(curve, 24, r, 10, false);
  if (taper) {
    // shrink toward the end: rebuild each ring around the curve point
    const p = g.attributes.position as THREE.BufferAttribute;
    const ring = 11; const pt = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / ring) / 24;
      curve.getPointAt(Math.min(1, u), pt);
      const k = 1 - taper * u;
      p.setXYZ(i, pt.x + (p.getX(i) - pt.x) * k, pt.y + (p.getY(i) - pt.y) * k, pt.z + (p.getZ(i) - pt.z) * k);
    }
    g.computeVertexNormals();
  }
  // round end caps
  const a = curve.getPointAt(0); const b = curve.getPointAt(1);
  const capA = new THREE.SphereGeometry(r, 10, 8).translate(a.x, a.y, a.z);
  const capB = new THREE.SphereGeometry(r * (1 - taper), 10, 8).translate(b.x, b.y, b.z);
  for (const c of [capA, capB]) c.deleteAttribute('uv');
  g.deleteAttribute('uv');
  return mergeGeometries([g.toNonIndexed(), capA.toNonIndexed(), capB.toNonIndexed()], false);
};

const tq = new THREE.Quaternion();
const te = new THREE.Euler();
/** Matrix from position, rotation (XYZ radians) and scale. */
export function T(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  tq.setFromEuler(te.set(rx, ry, rz));
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), tq, new THREE.Vector3(sx, sy, sz));
}

export const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Linear-space colour from hex, scaled. */
export const col = (hex: THREE.ColorRepresentation, k = 1): THREE.Color => new THREE.Color(hex).multiplyScalar(k);
