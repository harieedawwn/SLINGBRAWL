import { T, col, sph, tube } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

/** Axolotl: wide low body, three feathery gills per side, tail fin. Wears the backwards cap. */
export const axolotl: Species = {
  body: { sx: 0.66, sy: 0.56, sz: 0.58, pear: 0.12 },
  skin: 'ceramic',
  muzzle: { y: 0.53, sx: 0.24, sy: 0.085, sz: 0.11, color: 'body' },
  paintBody: (p, c) => { mix(c, '#fff2f4', 0.45 * belly(p, 0.3, 0.32, 0.26)); },
  face: {
    cy: 0.57, w: 1.04, h: 0.6, eyeX: 0.27, eyeY: 0.62, eyeR: 0.04, eye: 'bead', lid: '#1d130e',
    nose: 'none', noseY: 0.55, mouth: 'smile', mouthY: 0.53, mouthW: 0.09, blushX: 0.37, blushY: 0.56,
  },
  parts: (c) => {
    const { kit, look, top } = c;
    const gy = top - 0.24; const [rx] = c.ring(gy);
    for (const s of [-1, 1]) {
      for (const a of [0.75, 0.2, -0.35]) {
        const bx = s * rx * 0.9; const dx = Math.cos(a) * 0.32 * s; const dy = Math.sin(a) * 0.3;
        kit.add('skin', tube([[bx, gy, -0.04], [bx + dx * 0.55, gy + dy * 0.55, -0.06], [bx + dx, gy + dy, -0.1]], 0.038, 0.35), look.accent);
        for (let i = 1; i <= 3; i++) {
          const t = 0.3 + i * 0.2;
          kit.add('skin', sph(10), col(look.accent, 1.08), T(bx + dx * t, gy + dy * t + 0.022, -0.06 - 0.04 * t, 0, 0, a * s + s * 0.9, 0.024, 0.06, 0.024));
          kit.add('skin', sph(10), col(look.accent, 1.08), T(bx + dx * t, gy + dy * t - 0.022, -0.06 - 0.04 * t, 0, 0, a * s - s * 0.9, 0.024, 0.06, 0.024));
        }
      }
    }
    kit.add('skin', sph(24), (p, k) => { k.set(look.body); mix(k, look.accent, p.y > 0.3 ? 0.8 : 0); }, T(0, 0.18, -0.58, 0.55, 0, 0, 0.05, 0.17, 0.3), 'tail');
    limbs(c, col(look.body, 0.97), col(look.body, 0.97), { armY: 0.28 });
  },
};
