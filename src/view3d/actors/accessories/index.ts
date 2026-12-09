import * as THREE from 'three';
import { T, col, cone, cyl, dome, sph, torus } from '../recipes/kit';
import { registerAccessory, type Ctx } from '../recipes/mochi';

/**
 * Hat-socket accessories. Each one reads the body ring at the socket height, so it hugs any species'
 * head and squashes with the Jelly rig (all parts live under rig.tilt; nothing can detach).
 */
const H = Math.PI / 2;
const darker = (hex: string, k: number): THREE.Color => col(hex, k);

/** A ring hugging the body at height y (torus in the xz plane). */
function band(c: Ctx, bucket: 'cloth' | 'hard', y: number, grow: number, thick: number, paint: Parameters<Ctx['kit']['add']>[2], tiltX = 0, tiltZ = 0): void {
  const [rx, rz] = c.ring(y);
  c.kit.add(bucket, torus(0.12, Math.PI * 2, 48), paint, T(0, y, 0, H + tiltX, 0, tiltZ, rx * grow, rz * grow, thick));
}

registerAccessory('beanie', (c, color, tw) => {
  const yb = c.top - 0.27 + tw.dy; const [rx, rz] = c.ring(yb);
  c.kit.add('cloth', dome(40), (p, k) => { k.set(color); if (p.y < yb + 0.08) k.multiplyScalar(0.86 + 0.14 * Math.abs(Math.sin(Math.atan2(p.z, p.x) * 16))); }, T(0, yb, tw.dz, -0.1, 0, 0.07, rx * 1.1, 0.42, rz * 1.1));
  c.kit.add('cloth', sph(), color, T(0, yb + 0.42, tw.dz - 0.04, 0, 0, 0, 0.07, 0.055, 0.07));
});

registerAccessory('knight_helmet', (c, color, tw) => {
  const yb = c.top - 0.3 + tw.dy; const [rx, rz] = c.ring(yb);
  const dark = darker(color, 0.45);
  c.kit.add('hard', dome(40), color, T(0, yb, tw.dz, -0.06, 0, 0, rx * 1.03, 0.37, rz * 1.06));
  band(c, 'hard', yb + 0.01, 1.04, 0.5, darker(color, 0.8));
  // visor plate over the forehead, with slits
  const vy = yb + 0.13; const vz = c.ring(vy)[1] * 1.08 + tw.dz;
  c.kit.add('hard', sph(28), color, T(0, vy, vz - 0.04, -0.25, 0, 0, rx * 0.86, 0.12, 0.09));
  for (let i = -2; i <= 2; i++) c.kit.add('hard', sph(10), dark, T(i * 0.07, vy + 0.005, vz + 0.035 - Math.abs(i) * 0.012, -0.25, i * 0.25, 0, 0.016, 0.07, 0.02));
  // cheek guards down the sides of the face
  for (const s of [-1, 1]) {
    const gy = yb - 0.06; const [grx, grz] = c.ring(gy);
    c.kit.add('hard', sph(20), color, T(s * grx * 0.98, gy, grz * 0.28 + tw.dz, 0, s * 0.5, 0, 0.06, 0.16, 0.2));
  }
  // crest
  c.kit.add('hard', sph(), darker(color, 0.75), T(0, c.top + 0.05 + tw.dy, tw.dz - 0.03, 0, 0, 0, 0.04, 0.07, rz * 0.85));
  for (const s of [-1, 1]) c.kit.add('hard', sph(12), darker(color, 0.75), T(s * rx * 1.08, yb + 0.12, 0, 0, 0, 0, 0.035, 0.035, 0.035));
});

registerAccessory('scarf', (c, color) => {
  const y = 0.44;
  band(c, 'cloth', y, 0.97, 0.55, (p, k) => { k.set(color); k.multiplyScalar(0.88 + 0.12 * Math.abs(Math.sin(Math.atan2(p.z, p.x) * 18))); }, 0.08);
  const fx = 0.22; const fz = c.front(fx, 0.32);
  c.kit.add('cloth', sph(), color, T(fx, 0.31, fz + 0.03, -0.25, 0, 0.18, 0.075, 0.15, 0.035));
  for (let i = 0; i < 3; i++) c.kit.add('cloth', sph(8), darker(color, 0.85), T(fx + 0.025 * (i - 1) + 0.03, 0.16, fz + 0.06, 0, 0, 0.18, 0.018, 0.03, 0.018));
});

registerAccessory('cap_backwards', (c, color, tw) => {
  const yb = c.top - 0.22 + tw.dy; const [rx, rz] = c.ring(yb);
  c.kit.add('cloth', dome(36), (p, k) => { k.set(color); if (Math.abs(p.x) < 0.012) k.multiplyScalar(0.7); }, T(0, yb, tw.dz, 0.08, 0, 0, rx * 1.08, 0.27, rz * 1.08));
  c.kit.add('cloth', sph(10), darker(color, 0.8), T(0, yb + 0.27, tw.dz + 0.02, 0, 0, 0, 0.035, 0.022, 0.035));
  // bill pointing back, under-bill darker
  c.kit.add('cloth', cyl(28), (p, k) => { k.set(color); if (p.y < yb + 0.02) k.multiplyScalar(0.6); }, T(0, yb + 0.03, -rz * 1.08 - 0.1 + tw.dz, -0.12, 0, 0, 0.23, 0.028, 0.17));
  // adjuster hole at the front
  c.kit.add('cloth', sph(12), '#f2e6d0', T(0, yb + 0.06, c.ring(yb + 0.06)[1] * 1.08 + tw.dz, 0, 0, 0, 0.06, 0.035, 0.012));
});

registerAccessory('bandana', (c, color) => {
  const y = 0.45;
  band(c, 'cloth', y, 0.97, 0.4, color, 0.1);
  const fz = c.front(0, 0.38);
  c.kit.add('cloth', cone(3), (p, k) => { k.set(color); if (Math.hypot(p.x * 4, p.y - 0.3) % 0.18 < 0.03) k.set('#fff6e6'); }, T(0, y + 0.01, fz + 0.02, Math.PI - 0.32, 0, 0, 0.22, 0.24, 0.06));
  const [rx] = c.ring(y);
  c.kit.add('cloth', sph(12), color, T(rx * 0.86, y, 0.2, 0, 0, 0, 0.055, 0.05, 0.05));
  for (const a of [-0.5, 0.4]) c.kit.add('cloth', sph(10), color, T(rx * 0.9 + 0.05, y - 0.03, 0.2 + a * 0.12, 0, a, -0.6, 0.08, 0.03, 0.035));
});

registerAccessory('goggles', (c, color, tw) => {
  const y = c.top - 0.04 + tw.dy;
  band(c, 'cloth', c.top - 0.2, 0.98, 0.35, color, -0.2);
  const rim = '#c9a15a'; const glass = '#2f6f86';
  for (const s of [-1, 1]) {
    const x = s * 0.21; const z = 0.33 + tw.dz;
    c.kit.add('hard', torus(0.3, Math.PI * 2, 32), rim, T(x, y, z, -0.3, s * 0.3, 0, 0.125, 0.125, 0.16));
    c.kit.add('hard', sph(20), (p, k) => { k.set(glass); if (p.y > y + 0.04 && p.x * s < x * s) k.set('#d9f4ff'); }, T(x, y, z - 0.005, -0.3, s * 0.3, 0, 0.11, 0.11, 0.045));
    c.kit.add('cloth', sph(12), color, T(s * 0.36, y - 0.08, 0.16, 0, 0, s * 0.5, 0.04, 0.09, 0.04));
  }
  c.kit.add('hard', sph(10), rim, T(0, y - 0.01, 0.4 + tw.dz, 0, 0, 0, 0.06, 0.025, 0.025));
});

registerAccessory('headband', (c, color, tw) => {
  const y = c.top - 0.18 + tw.dy;
  band(c, 'cloth', y, 1.06, 0.75, color, -0.18);
  // lightning bolt badge on the front
  const sh = new THREE.Shape();
  [[0.02, 0.1], [-0.05, -0.005], [0.0, -0.005], [-0.025, -0.1], [0.055, 0.02], [0.005, 0.02], [0.03, 0.1]].forEach(([x, yy], i) => (i ? sh.lineTo(x!, yy!) : sh.moveTo(x!, yy!)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 });
  const fz = c.ring(y)[1] * 1.06 * Math.cos(0.18) + tw.dz;
  c.kit.add('hard', g, '#ff7a1a', T(0, y + 0.02, fz + 0.02, -0.18, 0, 0, 1.1));
  g.dispose();
});

registerAccessory('headphones', (c, color, tw) => {
  const y = c.top - 0.3 + tw.dy; const [rx] = c.ring(y);
  const R = rx + 0.05; const z = tw.dz;
  c.kit.add('hard', torus(0.1, Math.PI, 40), '#2b2d35', T(0, y, z, -0.12, 0, 0, R, c.top - y + 0.06, 0.4));
  for (const s of [-1, 1]) {
    c.kit.add('hard', cyl(24), color, T(s * (R + 0.02), y - 0.02, z + 0.01, 0, 0, H, 0.12, 0.08, 0.12));
    c.kit.add('hard', cyl(24), '#2b2d35', T(s * (R - 0.035), y - 0.02, z + 0.01, 0, 0, H, 0.1, 0.04, 0.1));
    c.kit.add('hard', sph(16), darker(color, 0.75), T(s * (R + 0.065), y - 0.02, z + 0.01, 0, 0, 0, 0.02, 0.07, 0.07));
  }
});
