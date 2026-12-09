import { T, sph } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

/** Frog: squat wide body, big eye bumps on top (goggles rest on them), wide grin, splayed toes. */
export const frog: Species = {
  body: { sx: 0.68, sy: 0.52, sz: 0.6, pear: 0.16 },
  paintBody: (p, c, look) => { mix(c, look.accent, belly(p, 0.28, 0.36, 0.27)); },
  face: {
    cy: 0.55, w: 1.1, h: 0.58, eyeX: 0.22, eyeY: 0.63, eyeR: 0.05, eye: 'bead', lid: '#1d130e',
    nose: 'none', noseY: 0.56, mouth: 'wide', mouthY: 0.52, mouthW: 0.15, blushX: 0.37, blushY: 0.56,
  },
  parts: (c) => {
    const { kit, look, top } = c;
    for (const s of [-1, 1]) kit.add('skin', sph(24), look.body, T(s * 0.21, top - 0.05, 0.2, 0, 0, 0, 0.15, 0.14, 0.15));
    limbs(c, look.body, look.body, { footW: 1.15, armY: 0.26 });
    for (const s of [-1, 1]) for (const t of [-1, 0, 1]) {
      const fx = s * 0.23 + t * 0.07; const fz = c.ring(0.05)[1] * 0.68 + 0.12 - Math.abs(t) * 0.02;
      kit.add('skin', sph(10), look.body, T(fx, 0.03, fz, 0, 0, 0, 0.04, 0.028, 0.04));
    }
  },
};
