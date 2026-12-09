import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { jelly, type FlashUniform } from '../../materials';
import { TAU, blobShadow, cnv, tex } from '../../util';
import type { Actor } from '../actor';
import { Jelly } from '../jelly';

function drawCanFaces(): HTMLCanvasElement {
  const W = 512; const Hh = 350; const [c, g] = cnv(W * 2, Hh);
  for (let i = 0; i < 2; i++) {
    g.save(); g.translate(i * W + W / 2, Hh / 2);
    const eye = (x: number, y: number, r: number, pr: number, px: number, py: number): void => {
      g.fillStyle = '#fff'; g.strokeStyle = '#1d1430'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#1d1430'; g.beginPath(); g.arc(x + px, y + py, pr, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px + pr * 0.35, y + py - pr * 0.35, pr * 0.3, 0, TAU); g.fill();
    };
    if (i === 0) {
      eye(-92, -40, 56, 26, 10, 8); eye(92, -40, 56, 26, -10, 8);
      g.strokeStyle = '#1d1430'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(-160, -120); g.lineTo(-40, -82); g.moveTo(160, -120); g.lineTo(40, -82); g.stroke();
      g.fillStyle = '#3a1630'; g.beginPath(); g.moveTo(-80, 70); g.quadraticCurveTo(0, 30, 80, 70); g.quadraticCurveTo(0, 150, -80, 70); g.fill();
      g.fillStyle = '#fff';
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 26 - 12, 58 + Math.abs(k) * 4); g.lineTo(k * 26 + 12, 58 + Math.abs(k) * 4); g.lineTo(k * 26, 82); g.fill(); }
    } else {
      eye(-92, -46, 64, 14, 0, 0); eye(92, -46, 64, 14, 0, 0);
      g.strokeStyle = '#1d1430'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(-150, -140); g.lineTo(-50, -150); g.moveTo(150, -140); g.lineTo(50, -150); g.stroke();
      g.fillStyle = '#3a1630'; g.beginPath(); g.ellipse(0, 78, 42, 52, 0, 0, TAU); g.fill();
    }
    g.restore();
  }
  return c;
}

function makeShared() {
  return {
  box: new RoundedBoxGeometry(0.96, 0.88, 0.96, 5, 0.22), cap: new THREE.CylinderGeometry(0.27, 0.29, 0.22, 28),
  top: new THREE.SphereGeometry(0.27, 28, 12, 0, TAU, 0, Math.PI / 2), nozzle: new THREE.CylinderGeometry(0.075, 0.085, 0.12, 16),
  puddle: new THREE.CylinderGeometry(0.6, 0.64, 0.05, 36), drip: new THREE.CapsuleGeometry(0.055, 0.14, 4, 10),
  face: new THREE.PlaneGeometry(0.66, 0.45), faces: drawCanFaces(),
  };
}
let shared: ReturnType<typeof makeShared> | undefined;
const geo = () => (shared ??= makeShared());
let metal: THREE.MeshStandardMaterial | undefined;
let white: THREE.MeshStandardMaterial | undefined;

/** Bình Sơn: glossy jelly spray can with metal cap, drips and a flat face (angry / shocked). Built for radius 0.56. */
export function makeSprayJelly(color: string, radius = 0.56): Actor {
  const G = geo();
  const root = new THREE.Group();
  const rig = new Jelly(root);
  const flash: FlashUniform = { value: 0 };
  const m = jelly(color, flash);
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, y: number, shadow = true): THREE.Mesh => {
    const mesh = new THREE.Mesh(g, mat); mesh.position.y = y; mesh.castShadow = shadow; rig.tilt.add(mesh); return mesh;
  };
  add(G.box, m, 0.47);
  add(G.puddle, m, 0.025, false).receiveShadow = true;
  for (const [x, z, l] of [[0.47, 0.2, 1], [-0.3, 0.47, 0.8], [0.15, 0.47, 1.2]] as const) {
    const d = add(G.drip, m, 0.3, false); d.position.x = x; d.position.z = z; d.scale.set(1, l, 1);
  }
  metal ??= new THREE.MeshStandardMaterial({ color: 0xc9cdd3, metalness: 0.85, roughness: 0.32 });
  white ??= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  add(G.cap, metal, 1.01);
  add(G.top, metal, 1.11, false).scale.y = 0.55;
  add(G.nozzle, white, 1.28, false);
  const ft = tex(G.faces); ft.repeat.set(0.5, 1);
  const face = new THREE.Mesh(G.face, new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.5, 0.482); rig.tilt.add(face);
  rig.tilt.scale.setScalar(radius / 0.56);
  const blob = blobShadow(1.5 * radius / 0.56, 1.5 * radius / 0.56, 0.5); root.add(blob);
  return { root, rig, flash, blob, color: new THREE.Color(color).getHex(), setExpr(i: number) { ft.offset.x = (i ? 1 : 0) * 0.5; } };
}
