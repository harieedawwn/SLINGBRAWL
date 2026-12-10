import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fabric, vinyl, type FlashUniform } from '../../materials';
import { dress } from '../../materials/proceduralTextures';
import { bodySegments } from '../../quality';
import { blobShadow, clamp, tex } from '../../util';
import type { Actor } from '../actor';
import { Jelly } from '../jelly';
import { FACE_COLS, FACE_ROWS, drawFaces, type FaceSpec } from './faces';
import { Kit, T, col, cone, sph, type Paint } from './kit';

/** Egg body shape (same family as the Capy body): radii, pear widening at the bottom. */
export interface BodySpec { sx: number; sy: number; sz: number; pear: number }

export interface Look { body: string; accent: string; hat?: { kind: string; color?: string }; extra?: { kind: string; color?: string }[] }

/** What species and accessory builders get to place parts on the body. */
export interface Ctx {
  kit: Kit;
  look: Look;
  shape: BodySpec;
  /** Height of the top of the head. */
  top: number;
  /** Body half-widths [x, z] at height y. */
  ring: (y: number) => [number, number];
  /** Front surface z at (x, y). */
  front: (x: number, y: number) => number;
  /** Cone ears placed so far (base, rotation, base radii, length): helmets cut holes for them. */
  ears: Ear[];
}

export interface Ear { pos: THREE.Vector3; rot: THREE.Euler; rx: number; rz: number; len: number }

export interface Species {
  body: BodySpec;
  /** Body surface: satin fur grain (default) or glazed ceramic / damp skin. */
  skin?: 'fur' | 'ceramic';
  face: FaceSpec;
  /** Vertex paint of the egg body (belly patch, mask). Default: plain body colour. */
  paintBody?: (p: THREE.Vector3, c: THREE.Color, look: Look) => void;
  /** Muzzle bump merged into the body before the face decal is projected. */
  muzzle?: { y: number; sx: number; sy: number; sz: number; color: 'body' | 'accent' };
  /** Ears, tail, limbs and species features. */
  parts: (c: Ctx) => void;
  /** Accessory shift from the default socket (e.g. headphones behind tall ears). */
  hatTweak?: { dy?: number; dz?: number; tilt?: number; scale?: number };
}

export type Accessory = (c: Ctx, color: string, tw: Required<NonNullable<Species['hatTweak']>>) => void;

function bodyGeometry(b: BodySpec): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, ...bodySegments());
  const p = g.attributes.position as THREE.BufferAttribute;
  const base = 0.7075 * b.sy;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i); let y = p.getY(i); let z = p.getZ(i);
    const k = 1 + b.pear * -y; x *= k; z *= k * 1.05;
    if (y < -0.55) y = -0.55 + (y + 0.55) * 0.35;
    z += 0.05 * Math.max(0, y) * Math.max(0, z);
    p.setXYZ(i, x * b.sx, y * b.sy + base, z * b.sz);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

export function ctxFor(kit: Kit, look: Look, b: BodySpec): Ctx {
  const base = 0.7075 * b.sy;
  const ring = (yo: number): [number, number] => {
    const y = clamp((yo - base) / b.sy, -0.55, 1);
    const r = Math.sqrt(Math.max(0, 1 - y * y)); const k = 1 + b.pear * -y;
    return [b.sx * k * r, b.sz * k * 1.05 * r + 0.05 * Math.max(0, y) * b.sz * r];
  };
  const front = (x: number, yo: number): number => {
    const [rx, rz] = ring(yo); const u = clamp(x / Math.max(1e-3, rx), -1, 1);
    return rz * Math.sqrt(1 - u * u);
  };
  return { kit, look, shape: b, top: base + b.sy, ring, front, ears: [] };
}

const ACCESSORIES = new Map<string, Accessory>();
export function registerAccessory(kind: string, a: Accessory): void { ACCESSORIES.set(kind, a); }
/** Place a species' parts and its accessories on a kit (no materials, no DOM): used by the build and the fit tests. */
export function placeParts(sp: Species, ctx: Ctx, look: Look): void {
  sp.parts(ctx);
  const tw = { dy: 0, dz: 0, tilt: 0, scale: 1, ...sp.hatTweak };
  const wear = (kind: string | undefined, color: string | undefined): void => {
    if (!kind || kind === 'none') return;
    ACCESSORIES.get(kind)?.(ctx, color ?? '#888888', tw);
  };
  wear(look.hat?.kind, look.hat?.color);
  for (const e of look.extra ?? []) wear(e.kind, e.color);
}

const atlases = new WeakMap<Species, HTMLCanvasElement>();

/** Build a Mochi-Orb hero from a species recipe and the hero's data look. ~4–5 draw calls (one per used bucket + face + blob). */
export function buildMochi(sp: Species, look: Look): Actor {
  const root = new THREE.Group();
  const rig = new Jelly(root);
  const flash: FlashUniform = { value: 0 };
  const kit = new Kit();
  const ctx = ctxFor(kit, look, sp.body);

  // body + muzzle: one geometry, decal projected onto it only (so arms in front stay clean)
  const shade = (p: THREE.Vector3, c: THREE.Color): void => {
    const sk = 0.93 + 0.07 * clamp(1 - (p.y - 0.1) / 1.0, 0, 1) + 0.05 * clamp(p.z / 0.6, 0, 1);
    c.multiplyScalar(sk);
  };
  const bodyPaint: Paint = (p, c) => { c.set(look.body); sp.paintBody?.(p, c, look); shade(p, c); };
  const parts: THREE.BufferGeometry[] = [];
  const bodyKit = new Kit();
  bodyKit.add('skin', bodyGeometry(sp.body), bodyPaint);
  if (sp.muzzle) {
    const m = sp.muzzle;
    const z = ctx.front(0, m.y) - m.sz * 0.55;
    bodyKit.add('skin', sph(36), m.color === 'accent' ? look.accent : look.body, T(0, m.y, z, 0, 0, 0, m.sx, m.sy, m.sz));
  }
  const bodyGeo = bodyKit.build().skin!;
  parts.push(bodyGeo);
  const decalTarget = new THREE.Mesh(bodyGeo);
  decalTarget.updateMatrixWorld(true);
  const f = sp.face;
  const dg = new DecalGeometry(decalTarget, new THREE.Vector3(0, f.cy, 1.0), new THREE.Euler(0, 0, 0), new THREE.Vector3(f.w, f.h, 1.3));

  placeParts(sp, ctx, look);

  const b = kit.build();
  const skinGeo = mergeGeometries(b.skin ? [bodyGeo, b.skin] : [bodyGeo], false);
  const skinMat = dress(vinyl(0xffffff, { vertexColors: true }, flash), sp.skin ?? 'fur');
  if (sp.skin === 'ceramic') { skinMat.clearcoat = 0.5; skinMat.clearcoatRoughness = 0.3; skinMat.sheen = 0.15; }
  const add = (geo: THREE.BufferGeometry | null, mat: THREE.Material): void => {
    if (!geo) return;
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; rig.tilt.add(m);
  };
  add(skinGeo, skinMat);
  const cloth = dress(fabric(0xffffff), 'knit'); cloth.vertexColors = true; cloth.sheenColor.setScalar(0.3);
  add(b.cloth, cloth);
  if (b.twill) { const tw2 = fabric(0xffffff); tw2.vertexColors = true; tw2.sheenColor.setScalar(0.3); tw2.roughness = 0.8; add(b.twill, tw2); }
  add(b.hard, vinyl(0xffffff, { vertexColors: true, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.2, sheen: 0 }, flash));
  add(b.metal, dress(vinyl(0xffffff, { vertexColors: true, clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0 }, flash), 'metal'));
  bodyGeo.dispose();

  let atlas = atlases.get(sp);
  if (!atlas) { atlas = drawFaces(f); atlases.set(sp, atlas); }
  const faceTex = tex(atlas); faceTex.repeat.set(1 / FACE_COLS, 1 / FACE_ROWS);
  const faceMat = new THREE.MeshPhysicalMaterial({ map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.35, clearcoat: 0.6 });
  rig.tilt.add(new THREE.Mesh(dg, faceMat));

  const blob = blobShadow(1.7 * sp.body.sx / 0.6, 1.5 * sp.body.sz / 0.57, 0.6); root.add(blob);
  const main = look.hat && look.hat.kind !== 'none' && look.hat.color ? look.hat.color : look.body;
  return {
    root, rig, flash, blob, color: new THREE.Color(main).getHex(),
    setExpr(i: number) { faceTex.offset.set((i % FACE_COLS) / FACE_COLS, 1 - (Math.floor(i / FACE_COLS) + 1) / FACE_ROWS); },
  };
}

// ---------- shared part helpers for species ----------
/** A pointed ear (unit cone, base at the given point) that hat accessories know about. */
export function ear(c: Ctx, paint: Paint, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number): void {
  c.kit.add('skin', cone(14), paint, T(x, y, z, rx, ry, rz, sx, sy, sz), 'ear');
  c.ears.push({ pos: new THREE.Vector3(x, y, z), rot: new THREE.Euler(rx, ry, rz), rx: sx, rz: sz, len: sy });
}

export function limbs(c: Ctx, arm: THREE.ColorRepresentation, foot: THREE.ColorRepresentation, o: { armY?: number; footW?: number } = {}): void {
  const ay = o.armY ?? 0.3; const fw = o.footW ?? 1;
  for (const s of [-1, 1]) {
    const [rx] = c.ring(ay);
    const ax = s * rx * 0.62; const az = c.front(ax, ay) - 0.02;
    c.kit.add('skin', sph(), arm, T(ax, ay, az, 0.3, 0, -s * 0.35, 0.085, 0.11, 0.08));
    c.kit.add('skin', sph(), foot, T(s * 0.2 * fw, 0.045, c.ring(0.05)[1] * 0.68, 0, 0, 0, 0.12 * fw, 0.06, 0.13));
    c.kit.add('skin', sph(), foot, T(s * 0.27 * fw, 0.05, -c.ring(0.05)[1] * 0.55, 0, 0, 0, 0.13 * fw, 0.065, 0.14));
  }
}

/** Belly patch mask in 0..1 on the body front. */
export function belly(p: THREE.Vector3, cy: number, rx: number, ry: number): number {
  if (p.z <= 0) return 0;
  const d = Math.hypot(p.x / rx, (p.y - cy) / ry);
  return clamp((1.08 - d) / 0.16, 0, 1) * clamp(p.z / 0.12, 0, 1);
}

export const mix = (c: THREE.Color, hex: THREE.ColorRepresentation, t: number): THREE.Color => (t > 0 ? c.lerp(col(hex), t) : c);
