import * as THREE from 'three';
import { BUMPER_PROPS } from '../bumpers';
import { TAU, cnv, speckle, tex } from '../../util';

const steel = new THREE.MeshStandardMaterial({ color: 0xc9cdd3, metalness: 0.7, roughness: 0.32 });
const darkSteel = new THREE.MeshStandardMaterial({ color: 0x5d6168, metalness: 0.6, roughness: 0.45 });
let bamboo: THREE.MeshStandardMaterial | undefined;

function bambooMat(): THREE.MeshStandardMaterial {
  if (bamboo) return bamboo;
  const [c, g] = cnv(128, 64); g.fillStyle = '#d8b06a'; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = 'rgba(120,80,30,.45)'; g.lineWidth = 3;
  for (let x = -64; x < 192; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, 64); g.stroke(); g.beginPath(); g.moveTo(x + 64, 0); g.lineTo(x, 64); g.stroke(); }
  speckle(g, 128, 64, 200, ['#a97c3f', '#ecc98a'], 1, 2);
  bamboo = new THREE.MeshStandardMaterial({ map: tex(c, true, [3, 1]), roughness: 0.85 });
  return bamboo;
}

export function bambooBasket(r: number, tiers = 3): THREE.Group {
  const g = new THREE.Group(); const m = bambooMat();
  for (let i = 0; i < tiers; i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, r * 0.5, 28), m); t.position.y = r * 0.25 + i * r * 0.5; t.castShadow = t.receiveShadow = true; g.add(t);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.05, 8, 28), m); band.rotation.x = Math.PI / 2; band.position.y = r * 0.5 + i * r * 0.5; g.add(band);
  }
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 28, 10, 0, TAU, 0, Math.PI / 3), m); lid.scale.y = 0.55; lid.position.y = tiers * r * 0.5; lid.castShadow = true; g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 12, 8), m); knob.position.y = tiers * r * 0.5 + r * 0.5; g.add(knob);
  return g;
}

/** Wok lid on a coil spring, standing on the wall line and facing the court (+x faces right, so the left one is turned around). */
function panLidSpring(r: number, faceRight: boolean): THREE.Group {
  const wob = new THREE.Group(); const k = r / 0.8;
  const inner = new THREE.Group(); wob.add(inner);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.3 * k, 1.1 * k, 1.3 * k), darkSteel); plate.position.set(-0.18 * k, 0.55 * k, 0); plate.castShadow = true; inner.add(plate);
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60; const a = t * TAU * 5; coil.push(new THREE.Vector3(t * 0.62 * k, 0.55 * k + Math.cos(a) * 0.17 * k, Math.sin(a) * 0.17 * k)); }
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 120, 0.035 * k, 8), steel); spring.castShadow = true; inner.add(spring);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62 * k, 32, 14, 0, TAU, 0, Math.PI / 2.4), steel);
  dome.rotation.z = -Math.PI / 2; dome.scale.set(0.55, 1, 1); dome.position.set(0.9 * k, 0.55 * k, 0); dome.castShadow = true; inner.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6 * k, 0.04 * k, 8, 32), steel); rim.rotation.y = Math.PI / 2; rim.position.set(0.7 * k, 0.55 * k, 0); inner.add(rim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1 * k, 0.03 * k, 8, 16), darkSteel); handle.rotation.y = Math.PI / 2; handle.position.set(1.07 * k, 0.55 * k, 0); inner.add(handle);
  inner.rotation.y = faceRight ? 0 : Math.PI;
  inner.rotation.z = 0;
  return wob;
}

BUMPER_PROPS.pan_lid_spring = (b) => panLidSpring(b.r, b.x < 0);
BUMPER_PROPS.steamer = (b) => bambooBasket(b.r, 3);
