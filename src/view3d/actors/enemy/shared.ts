import * as THREE from 'three';
import { jelly, type FlashUniform } from '../../materials';
import { TAU, blobShadow, cnv, tex } from '../../util';
import type { Actor } from '../actor';
import { Jelly } from '../jelly';

export interface FaceStyle { brows: boolean; mouth: 'teeth' | 'grim' | 'bar' }

/** Two-cell face atlas: left = angry, right = shocked (stun / hurt). Same convention as the Bình Sơn can. */
export function drawEnemyFaces(style: FaceStyle): HTMLCanvasElement {
  const W = 512; const Hh = 350; const [c, g] = cnv(W * 2, Hh);
  for (let i = 0; i < 2; i++) {
    g.save(); g.translate(i * W + W / 2, Hh / 2);
    const eye = (x: number, y: number, r: number, pr: number, px: number, py: number): void => {
      g.fillStyle = '#fff'; g.strokeStyle = '#1d1430'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#1d1430'; g.beginPath(); g.arc(x + px, y + py, pr, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px + pr * 0.35, y + py - pr * 0.35, pr * 0.3, 0, TAU); g.fill();
    };
    g.strokeStyle = '#1d1430'; g.lineCap = 'round';
    if (i === 0) {
      eye(-92, -40, 56, 26, 10, 8); eye(92, -40, 56, 26, -10, 8);
      if (style.brows) { g.lineWidth = 22; g.beginPath(); g.moveTo(-160, -120); g.lineTo(-40, -82); g.moveTo(160, -120); g.lineTo(40, -82); g.stroke(); }
      g.fillStyle = '#3a1630';
      if (style.mouth === 'teeth') {
        g.beginPath(); g.moveTo(-80, 70); g.quadraticCurveTo(0, 30, 80, 70); g.quadraticCurveTo(0, 150, -80, 70); g.fill();
        g.fillStyle = '#fff';
        for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 26 - 12, 58 + Math.abs(k) * 4); g.lineTo(k * 26 + 12, 58 + Math.abs(k) * 4); g.lineTo(k * 26, 82); g.fill(); }
      } else if (style.mouth === 'grim') { g.lineWidth = 20; g.beginPath(); g.moveTo(-70, 100); g.quadraticCurveTo(0, 60, 70, 100); g.stroke(); }
      else { g.lineWidth = 18; g.beginPath(); g.moveTo(-60, 90); g.lineTo(60, 90); g.stroke(); }
    } else {
      eye(-92, -46, 64, 14, 0, 0); eye(92, -46, 64, 14, 0, 0);
      g.lineWidth = 18; g.beginPath(); g.moveTo(-150, -140); g.lineTo(-50, -150); g.moveTo(150, -140); g.lineTo(50, -150); g.stroke();
      g.fillStyle = '#3a1630'; g.beginPath(); g.ellipse(0, 78, 42, 52, 0, 0, TAU); g.fill();
    }
    g.restore();
  }
  return c;
}

export interface EnemyRig {
  root: THREE.Group; rig: Jelly; flash: FlashUniform; blob: THREE.Mesh;
  /** Flat face texture (offset toggles angry/shocked). */
  face: THREE.MeshStandardMaterial; ft: THREE.CanvasTexture;
  mat: THREE.MeshPhysicalMaterial;
  add(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow?: boolean): THREE.Mesh;
}

/** Common scaffolding: root, jelly rig, glossy jelly material, face quad and blob shadow. */
export function startEnemy(color: string, radius: number, base: number, faceGeo: THREE.PlaneGeometry, faceAt: [number, number, number], style: FaceStyle): EnemyRig {
  const root = new THREE.Group();
  const rig = new Jelly(root);
  const flash: FlashUniform = { value: 0 };
  const mat = jelly(color, flash);
  const ft = tex(drawEnemyFaces(style)); ft.repeat.set(0.5, 1);
  const face = new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  const fm = new THREE.Mesh(faceGeo, face); fm.position.set(...faceAt); rig.tilt.add(fm);
  rig.tilt.scale.setScalar(radius / base);
  const blob = blobShadow(1.5 * radius / base, 1.5 * radius / base, 0.5); root.add(blob);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow = true): THREE.Mesh => {
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = shadow; rig.tilt.add(mesh); return mesh;
  };
  return { root, rig, flash, blob, face, ft, mat, add };
}

export function finish(r: EnemyRig, color: string): Actor {
  return { root: r.root, rig: r.rig, flash: r.flash, blob: r.blob, color: new THREE.Color(color).getHex(), setExpr(i: number) { r.ft.offset.x = (i ? 1 : 0) * 0.5; } };
}
