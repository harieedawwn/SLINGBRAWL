import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fabric, vinyl, type FlashUniform } from '../../materials';
import { bodySegments } from '../../quality';
import { TAU, blobShadow, clamp, cnv, tex } from '../../util';
import type { Actor } from '../actor';
import { Jelly } from '../jelly';

export interface HeroLook { body: string; accent: string; hat: string }

const FACE = { w: 0.98, h: 0.66, cy: 0.56, cellW: 600, cellH: Math.round((600 * 0.64) / 0.98), cols: 3, rows: 2 };
const CELLS = ['idle', 'blink', 'aim', 'fly', 'hit', 'happy'] as const;

function drawCapyFaces(): HTMLCanvasElement {
  const [c, g] = cnv(FACE.cellW * FACE.cols, FACE.cellH * FACE.rows);
  const s = FACE.cellW / FACE.w;
  CELLS.forEach((name, i) => {
    const ox = (i % 3) * FACE.cellW; const oy = Math.floor(i / 3) * FACE.cellH;
    g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, FACE.cellW - 4, FACE.cellH - 4); g.clip();
    const P = (x: number, y: number): [number, number] => [ox + (x / FACE.w + 0.5) * FACE.cellW, oy + (0.5 - (y - FACE.cy) / FACE.h) * FACE.cellH];
    const dark = '#1d130e'; const brown = '#4b2f22';
    const blush = (a = 0.42): void => {
      for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.345, 0.55); g.fillStyle = `rgba(255,120,120,${a})`; g.beginPath(); g.ellipse(x, y, 0.062 * s, 0.034 * s, 0, 0, TAU); g.fill(); }
    };
    const nose = (): void => {
      const [x, y] = P(0, 0.578); g.fillStyle = brown; g.beginPath(); g.roundRect(x - 0.075 * s, y - 0.028 * s, 0.15 * s, 0.056 * s, 0.026 * s); g.fill();
      g.fillStyle = '#1e120c';
      for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(x + sx * 0.04 * s, y + 0.004 * s, 0.018 * s, 0.01 * s, sx * 0.4, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - 0.03 * s, y - 0.017 * s, 0.025 * s, 0.006 * s, 0, 0, TAU); g.fill();
    };
    const stroke = (w: number): void => { g.strokeStyle = dark; g.lineWidth = w * s; g.lineCap = 'round'; g.lineJoin = 'round'; };
    const eyes = (ry = 1, look: [number, number] = [0, 0]): void => {
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * 0.255, 0.675);
        const ex = x + look[0] * s; const ey = y + look[1] * s;
        g.fillStyle = dark; g.beginPath(); g.ellipse(ex, ey, 0.044 * s, 0.048 * s * ry, 0, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 0.014 * s, ey - 0.017 * s * ry, 0.014 * s, 0, TAU); g.fill();
        g.beginPath(); g.arc(ex - 0.015 * s, ey + 0.017 * s * ry, 0.008 * s, 0, TAU); g.fill();
      }
    };
    const mouthW = (): void => {
      stroke(0.014); const [x, y] = P(0, 0.51); g.beginPath();
      g.moveTo(x, y - 0.012 * s); g.lineTo(x, y + 0.012 * s); g.moveTo(x - 0.05 * s, y + 0.004 * s);
      g.quadraticCurveTo(x - 0.025 * s, y + 0.032 * s, x, y + 0.012 * s); g.quadraticCurveTo(x + 0.025 * s, y + 0.032 * s, x + 0.05 * s, y + 0.004 * s); g.stroke();
    };
    if (name === 'idle') { blush(); eyes(); nose(); mouthW(); }
    if (name === 'blink') {
      blush(); stroke(0.016);
      for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.255, 0.668); g.beginPath(); g.arc(x, y - 0.02 * s, 0.045 * s, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
      nose(); mouthW();
    }
    if (name === 'aim') {
      blush(0.55);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * 0.25, 0.66); g.save(); g.beginPath();
        g.moveTo(x - 0.09 * s, y - (sx < 0 ? 0.045 : 0.005) * s); g.lineTo(x + 0.09 * s, y - (sx < 0 ? 0.005 : 0.045) * s);
        g.lineTo(x + 0.09 * s, y + 0.08 * s); g.lineTo(x - 0.09 * s, y + 0.08 * s); g.closePath(); g.clip();
        g.fillStyle = dark; g.beginPath(); g.ellipse(x, y, 0.046 * s, 0.045 * s, 0, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 0.015 * s, y + 0.005 * s, 0.013 * s, 0, TAU); g.fill(); g.restore();
        stroke(0.026); const [bx, by] = P(sx * 0.25, 0.735); g.beginPath(); g.moveTo(bx - sx * 0.075 * s, by - 0.02 * s); g.lineTo(bx + sx * 0.06 * s, by + 0.022 * s); g.stroke();
      }
      nose();
      const [x, y] = P(0, 0.5); g.fillStyle = '#fff'; stroke(0.012); g.beginPath(); g.roundRect(x - 0.065 * s, y - 0.02 * s, 0.13 * s, 0.042 * s, 0.014 * s); g.fill(); g.stroke();
      g.beginPath();
      for (let k = -1; k <= 1; k++) { g.moveTo(x + k * 0.03 * s, y - 0.02 * s); g.lineTo(x + k * 0.03 * s, y + 0.022 * s); }
      g.moveTo(x - 0.065 * s, y); g.lineTo(x + 0.065 * s, y); g.lineWidth = 0.007 * s; g.stroke();
    }
    if (name === 'fly') {
      blush(0.35); eyes(0.72, [0, 0.004]); stroke(0.02);
      for (const sx of [-1, 1]) { const [bx, by] = P(sx * 0.255, 0.74); g.beginPath(); g.moveTo(bx - sx * 0.06 * s, by - 0.006 * s); g.lineTo(bx + sx * 0.05 * s, by + 0.012 * s); g.stroke(); }
      nose(); stroke(0.014); const [x, y] = P(0, 0.507); g.beginPath(); g.moveTo(x - 0.035 * s, y); g.lineTo(x + 0.035 * s, y + 0.004 * s); g.stroke();
    }
    if (name === 'hit') {
      blush(0.6); stroke(0.013);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * 0.255, 0.675); g.beginPath();
        for (let q = 0; q < 2.6 * TAU; q += 0.15) { const r = 0.004 * s + q * 0.0042 * s; g.lineTo(x + Math.cos(q * sx) * r, y + Math.sin(q * sx) * r); }
        g.stroke();
      }
      nose();
      const [x, y] = P(0, 0.49); g.fillStyle = '#5a2620'; g.beginPath(); g.moveTo(x - 0.06 * s, y);
      for (let k = 0; k <= 6; k++) g.lineTo(x - 0.06 * s + k * 0.02 * s, y - (k % 2 ? 0.014 : 0) * s);
      g.quadraticCurveTo(x, y + 0.075 * s, x - 0.06 * s, y); g.fill();
      g.fillStyle = '#ff8a95'; g.beginPath(); g.ellipse(x, y + 0.03 * s, 0.026 * s, 0.014 * s, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(140,200,255,.85)'; const [sx2, sy2] = P(0.39, 0.74); g.beginPath(); g.moveTo(sx2, sy2 - 0.04 * s);
      g.quadraticCurveTo(sx2 + 0.03 * s, sy2, sx2, sy2 + 0.015 * s); g.quadraticCurveTo(sx2 - 0.03 * s, sy2, sx2, sy2 - 0.04 * s); g.fill();
    }
    if (name === 'happy') {
      blush(0.6); stroke(0.02);
      for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.255, 0.66); g.beginPath(); g.arc(x, y + 0.02 * s, 0.045 * s, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
      nose(); const [x, y] = P(0, 0.5); g.fillStyle = '#5a2620'; g.beginPath(); g.moveTo(x - 0.055 * s, y - 0.012 * s); g.lineTo(x + 0.055 * s, y - 0.012 * s);
      g.quadraticCurveTo(x, y + 0.07 * s, x - 0.055 * s, y - 0.012 * s); g.fill();
      g.fillStyle = '#ff8a95'; g.beginPath(); g.ellipse(x, y + 0.02 * s, 0.024 * s, 0.012 * s, 0, 0, TAU); g.fill();
    }
    g.restore();
  });
  return c;
}

function capyBodyGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, ...bodySegments());
  const p = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i); let y = p.getY(i); let z = p.getZ(i);
    const k = 1 + 0.09 * -y; x *= k; z *= k * 1.05;
    if (y < -0.55) y = -0.55 + (y + 0.55) * 0.35;
    z += 0.05 * Math.max(0, y) * Math.max(0, z);
    x *= 0.6; y = y * 0.62 + 0.44; z *= 0.57;
    p.setXYZ(i, x, y, z);
    const sk = 0.93 + 0.07 * clamp(1 - (y - 0.1) / 1.0, 0, 1) + 0.05 * clamp(z / 0.6, 0, 1);
    col.push(sk, sk, sk);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
function muzzleGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 48, 32); g.scale(0.29, 0.16, 0.2); g.translate(0, 0.47, 0.455);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count * 3).fill(1), 3));
  return g;
}
function beanieGeometry(): THREE.BufferGeometry {
  const pts = [[0.405, 0.8], [0.455, 0.805], [0.49, 0.84], [0.5, 0.9], [0.494, 0.96], [0.47, 0.995], [0.44, 1.005], [0.452, 1.03], [0.44, 1.1], [0.405, 1.16], [0.335, 1.22], [0.24, 1.26], [0.12, 1.28], [0.0, 1.285]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 96);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
    const a = Math.atan2(z, x); const r = Math.hypot(x, z);
    let k = 1;
    if (y < 1.0) k += 0.03 * Math.pow(Math.abs(Math.sin(a * 16)), 0.6);
    else k += 0.012 * Math.sin(a * 26) * clamp((1.25 - y) / 0.25, 0, 1);
    p.setX(i, r ? x * k : 0); p.setZ(i, r ? z * k : 0);
  }
  g.computeVertexNormals();
  return g;
}

let shared: { body: THREE.BufferGeometry; beanie: THREE.BufferGeometry; nub: THREE.SphereGeometry; faces: HTMLCanvasElement } | undefined;
const geo = () => (shared ??= {
  body: mergeGeometries([capyBodyGeometry(), muzzleGeometry()], true),
  beanie: beanieGeometry(), nub: new THREE.SphereGeometry(1, 20, 14), faces: drawCapyFaces(),
});

/** Capybara hero: egg body + muzzle, face decal atlas, ear/arm/foot nubs, knit beanie. */
export function makeCapy(look: HeroLook): Actor {
  const G = geo();
  const root = new THREE.Group();
  const rig = new Jelly(root);
  const flash: FlashUniform = { value: 0 };
  const bodyMat = vinyl(look.body, { vertexColors: true }, flash);
  const muzMat = vinyl(look.accent, { roughness: 0.62 }, flash);
  const body = new THREE.Mesh(G.body, [bodyMat, muzMat]); body.castShadow = true; rig.tilt.add(body);
  body.updateMatrixWorld(true);
  const dg = new DecalGeometry(body, new THREE.Vector3(0, FACE.cy, 1.0), new THREE.Euler(0, 0, 0), new THREE.Vector3(FACE.w, FACE.h, 1.2));
  const faceTex = tex(G.faces); faceTex.repeat.set(1 / FACE.cols, 1 / FACE.rows);
  const faceMat = new THREE.MeshPhysicalMaterial({ map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.35, clearcoat: 0.6 });
  rig.tilt.add(new THREE.Mesh(dg, faceMat));
  const bodyC = new THREE.Color(look.body);
  const darkMat = vinyl(bodyC.clone().multiplyScalar(0.68), { roughness: 0.7 }, flash);
  const armMat = vinyl(bodyC.clone().multiplyScalar(0.94), {}, flash);
  const nub = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: THREE.Material = darkMat, rx = 0, rz = 0): void => {
    const n = new THREE.Mesh(G.nub, m); n.position.set(x, y, z); n.scale.set(sx, sy, sz); n.rotation.set(rx, 0, rz); n.castShadow = true; rig.tilt.add(n);
  };
  for (const s of [-1, 1]) {
    nub(s * 0.405, 0.8, 0.02, 0.06, 0.085, 0.055, darkMat, 0, s * 0.5);
    nub(s * 0.33, 0.27, 0.41, 0.085, 0.11, 0.08, armMat, 0.3, -s * 0.3);
    nub(s * 0.2, 0.045, 0.37, 0.12, 0.06, 0.13); nub(s * 0.27, 0.05, -0.3, 0.13, 0.065, 0.14);
  }
  const hatMat = fabric(look.hat);
  const hat = new THREE.Mesh(G.beanie, hatMat); hat.castShadow = true;
  const hatG = new THREE.Group(); hatG.add(hat); hatG.rotation.set(-0.1, 0, 0.07); hatG.position.set(0, 0, -0.02); rig.tilt.add(hatG);
  const knob = new THREE.Mesh(G.nub, hatMat); knob.scale.set(0.07, 0.055, 0.07); knob.position.set(0, 1.29, 0); hat.add(knob);
  const blob = blobShadow(1.7, 1.5, 0.6); root.add(blob);
  return {
    root, rig, flash, blob, color: new THREE.Color(look.hat).getHex(),
    setExpr(i: number) { faceTex.offset.set((i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 2); },
  };
}
