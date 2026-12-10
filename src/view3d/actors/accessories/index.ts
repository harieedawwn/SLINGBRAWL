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
function band(c: Ctx, bucket: 'cloth' | 'twill' | 'hard' | 'metal', y: number, grow: number, thick: number, paint: Parameters<Ctx['kit']['add']>[2], tiltX = 0, tiltZ = 0, tag?: string): void {
  const [rx, rz] = c.ring(y);
  c.kit.add(bucket, torus(0.12, Math.PI * 2, 48), paint, T(0, y, 0, H + tiltX, 0, tiltZ, rx * grow, rz * grow, thick), tag);
}

registerAccessory('beanie', (c, color, tw) => {
  // Sits on the crown: the brim starts at yb, above any temple ears (see capy.ts). Fold-up cuff + pompom.
  const yb = c.top - 0.27 + tw.dy; const [rx, rz] = c.ring(yb);
  c.kit.add('cloth', dome(40), color, T(0, yb, tw.dz, -0.08, 0, 0, rx * 1.1, 0.42, rz * 1.1), 'hat');
  band(c, 'cloth', yb + 0.075, 1.16, 0.62, col(color, 0.92), -0.08, 0, 'hat');
  c.kit.add('cloth', sph(), col(color, 1.04), T(0, yb + 0.44, tw.dz - 0.04, 0, 0, 0, 0.1, 0.085, 0.1), 'hat');
});

registerAccessory('knight_helmet', (c, color, tw) => {
  const yb = c.top - 0.3 + tw.dy; const [rx, rz] = c.ring(yb);
  const dark = darker(color, 0.45);
  const shell = T(0, yb, tw.dz, -0.06, 0, 0, rx * 1.03, 0.37, rz * 1.06);
  c.kit.add('metal', dome(40), color, shell, 'hat');
  band(c, 'metal', yb + 0.01, 1.04, 0.5, darker(color, 0.8));
  // ear holes: where each ear's axis leaves the shell, a dark rolled rim hugs the ear (no ear spears the solid shell)
  const inv = shell.clone().invert(); const p = new THREE.Vector3(); const dir = new THREE.Vector3();
  for (const e of c.ears) {
    dir.set(0, 1, 0).applyEuler(e.rot);
    let hit = -1;
    for (let i = 0; i <= 60; i++) {
      const t = (e.len * i) / 60; p.copy(e.pos).addScaledVector(dir, t).applyMatrix4(inv);
      if (p.y >= 0 && p.length() >= 1) { hit = t; break; }
    }
    if (hit <= 0) continue; // ear base already outside the shell, or never reaches it
    const u = hit / e.len; const at = e.pos.clone().addScaledVector(dir, hit);
    const rim = T(at.x, at.y, at.z, e.rot.x, e.rot.y, e.rot.z).multiply(new THREE.Matrix4().makeRotationX(-H)
      .scale(new THREE.Vector3(e.rx * (1 - u) * 1.12 + 0.02, e.rz * (1 - u) * 1.12 + 0.02, 0.16)));
    c.kit.add('metal', torus(0.24, Math.PI * 2, 28), darker(color, 0.4), rim, 'earHole');
  }
  // visor plate over the forehead, with slits
  const vy = yb + 0.13; const vz = c.ring(vy)[1] * 1.08 + tw.dz;
  c.kit.add('metal', sph(28), color, T(0, vy, vz - 0.04, -0.25, 0, 0, rx * 0.86, 0.12, 0.09));
  for (let i = -2; i <= 2; i++) c.kit.add('metal', sph(10), dark, T(i * 0.07, vy + 0.005, vz + 0.035 - Math.abs(i) * 0.012, -0.25, i * 0.25, 0, 0.016, 0.07, 0.02));
  // cheek guards down the sides of the face
  for (const s of [-1, 1]) {
    const gy = yb - 0.06; const [grx, grz] = c.ring(gy);
    c.kit.add('metal', sph(20), color, T(s * grx * 0.98, gy, grz * 0.28 + tw.dz, 0, s * 0.5, 0, 0.06, 0.16, 0.2));
  }
  // crest (red plume like the prop sheet) and rivets
  c.kit.add('cloth', sph(), '#d8332b', T(0, c.top + 0.08 + tw.dy, tw.dz - 0.03, 0, 0, 0, 0.05, 0.1, rz * 0.8));
  for (const s of [-1, 1]) c.kit.add('metal', sph(12), darker(color, 0.75), T(s * rx * 1.08, yb + 0.12, 0, 0, 0, 0, 0.035, 0.035, 0.035));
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
  c.kit.add('twill', dome(36), (p, k) => { k.set(color); if (Math.abs(p.x) < 0.012) k.multiplyScalar(0.7); }, T(0, yb, tw.dz, 0.08, 0, 0, rx * 1.08, 0.27, rz * 1.08));
  c.kit.add('twill', sph(10), darker(color, 0.8), T(0, yb + 0.27, tw.dz + 0.02, 0, 0, 0, 0.035, 0.022, 0.035));
  // bill pointing back, under-bill darker
  c.kit.add('twill', cyl(28), (p, k) => { k.set(color); if (p.y < yb + 0.02) k.multiplyScalar(0.6); }, T(0, yb + 0.03, -rz * 1.08 - 0.1 + tw.dz, -0.12, 0, 0, 0.23, 0.028, 0.17));
  // adjuster hole at the front
  c.kit.add('twill', sph(12), '#f2e6d0', T(0, yb + 0.06, c.ring(yb + 0.06)[1] * 1.08 + tw.dz, 0, 0, 0, 0.06, 0.035, 0.012));
});

registerAccessory('bandana', (c, color) => {
  const y = 0.45;
  band(c, 'twill', y, 0.97, 0.4, color, 0.1);
  const fz = c.front(0, 0.38);
  c.kit.add('twill', cone(3), (p, k) => { k.set(color); if (Math.hypot(p.x * 4, p.y - 0.3) % 0.18 < 0.03) k.set('#fff6e6'); }, T(0, y + 0.01, fz + 0.02, Math.PI - 0.32, 0, 0, 0.22, 0.24, 0.06));
  const [rx] = c.ring(y);
  c.kit.add('twill', sph(12), color, T(rx * 0.86, y, 0.2, 0, 0, 0, 0.055, 0.05, 0.05));
  for (const a of [-0.5, 0.4]) c.kit.add('twill', sph(10), color, T(rx * 0.9 + 0.05, y - 0.03, 0.2 + a * 0.12, 0, a, -0.6, 0.08, 0.03, 0.035));
});

registerAccessory('goggles', (c, color, tw) => {
  const y = c.top - 0.04 + tw.dy;
  band(c, 'twill', c.top - 0.2, 0.98, 0.35, color, -0.2);
  const rim = '#c9a15a'; const glass = '#2f6f86';
  for (const s of [-1, 1]) {
    const x = s * 0.21; const z = 0.33 + tw.dz;
    c.kit.add('hard', torus(0.3, Math.PI * 2, 32), rim, T(x, y, z, -0.3, s * 0.3, 0, 0.125, 0.125, 0.16));
    c.kit.add('hard', sph(20), (p, k) => { k.set(glass); if (p.y > y + 0.04 && p.x * s < x * s) k.set('#d9f4ff'); }, T(x, y, z - 0.005, -0.3, s * 0.3, 0, 0.11, 0.11, 0.045));
    c.kit.add('twill', sph(12), color, T(s * 0.36, y - 0.08, 0.16, 0, 0, s * 0.5, 0.04, 0.09, 0.04));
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
