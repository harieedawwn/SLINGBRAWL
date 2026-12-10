import * as THREE from 'three';
import { TAU } from '../../util';
import { BUMPER_PROPS } from '../bumpers';

const ice = new THREE.MeshPhysicalMaterial({ color: 0xcfeeff, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.88, emissive: 0x2a7aa8, emissiveIntensity: 0.18 });
const snow = new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: 0.95 });
const stone = new THREE.MeshStandardMaterial({ color: 0xa9b6c2, roughness: 0.85 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x3b4352, roughness: 0.85 });

export function icicles(n: number, len: number, spread: number): THREE.Group {
  const g = new THREE.Group(); const geo = new THREE.ConeGeometry(0.07, 1, 8); geo.rotateX(Math.PI);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, ice); const l = len * (0.5 + ((i * 37) % 10) / 14);
    m.scale.set(1, l, 1); m.position.set((i / Math.max(1, n - 1) - 0.5) * spread, -l / 2, 0); g.add(m);
  }
  return g;
}

/** Frozen fountain: stone basin full of ice, a tiered frozen spout and a snow cap. Built for r 0.9. */
function frozenFountain(r: number): THREE.Group {
  const wob = new THREE.Group(); const k = r / 0.9;
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * k, 0.95 * k, 0.4 * k, 32), stone); basin.position.y = 0.2 * k; basin.castShadow = basin.receiveShadow = true; wob.add(basin);
  const sheet = new THREE.Mesh(new THREE.CylinderGeometry(0.78 * k, 0.78 * k, 0.06 * k, 32), ice); sheet.position.y = 0.4 * k; wob.add(sheet);
  for (const [y, rr, h] of [[0.65, 0.34, 0.5], [1.05, 0.22, 0.4], [1.35, 0.12, 0.35]] as const) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(rr * k * 0.85, rr * k, h * k, 20), ice); t.position.y = y * k; t.castShadow = true; wob.add(t);
  }
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.1 * k, 0.35 * k, 12), ice); top.position.y = 1.7 * k; wob.add(top);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU; const c = new THREE.Mesh(new THREE.ConeGeometry(0.06 * k, 0.4 * k, 6), ice);
    c.position.set(Math.cos(a) * 0.82 * k, 0.55 * k, Math.sin(a) * 0.82 * k); c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); wob.add(c);
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6 * k, 20, 10, 0, TAU, 0, Math.PI / 2), snow); cap.scale.y = 0.35; cap.position.y = 0.43 * k; wob.add(cap);
  return wob;
}

/** Old tyre stack under a snow cap. */
function snowTyre(r: number): THREE.Group {
  const wob = new THREE.Group(); const k = r / 0.72;
  for (let i = 0; i < 2; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.5 * k, 0.24 * k, 14, 28), rubber);
    t.rotation.x = Math.PI / 2; t.position.y = (0.24 + i * 0.44) * k; t.rotation.z = i * 0.4; t.castShadow = t.receiveShadow = true; wob.add(t);
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55 * k, 20, 10, 0, TAU, 0, Math.PI / 2), snow); cap.scale.y = 0.4; cap.position.y = 0.82 * k; cap.castShadow = true; wob.add(cap);
  return wob;
}

BUMPER_PROPS.frozen_fountain = (b) => frozenFountain(b.r);
BUMPER_PROPS.snow_tyre = (b) => snowTyre(b.r);
