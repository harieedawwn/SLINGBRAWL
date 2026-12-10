import { T, col, cone, smooth, tube } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

/** Tuxedo cat: tall ears, white bib and paws, long tail up. Wears the bandana. */
export const cat: Species = {
  body: { sx: 0.62, sy: 0.64, sz: 0.58, pear: 0.1 },
  paintBody: (p, c, look) => {
    const chin = p.z > 0 ? smooth(1.1, 0.85, Math.hypot(p.x / 0.25, (p.y - 0.5) / 0.12)) : 0;
    mix(c, look.accent, Math.max(belly(p, 0.28, 0.3, 0.26), chin));
  },
  muzzle: { y: 0.515, sx: 0.19, sy: 0.11, sz: 0.15, color: 'accent' },
  face: {
    cy: 0.63, w: 1.0, h: 0.66, eyeX: 0.21, eyeY: 0.69, eyeR: 0.058, eye: 'iris', iris: '#d6cf3a', slit: true, lid: '#f4f1ec',
    nose: 'cat', noseY: 0.57, mouth: 'w', mouthY: 0.525, mouthW: 0.045, blushX: 0.33, blushY: 0.575, whiskers: '#c9c4bc',
  },
  parts: (c) => {
    const { kit, look, top } = c;
    for (const s of [-1, 1]) {
      kit.add('skin', cone(14), look.body, T(s * 0.27, top - 0.15, -0.03, -0.05, 0, -s * 0.32, 0.13, 0.25, 0.08));
      kit.add('skin', cone(10), '#f2a0b0', T(s * 0.265, top - 0.14, 0.035, -0.05, 0, -s * 0.32, 0.075, 0.17, 0.03));
    }
    kit.add('skin', tube([[0.16, 0.16, -0.46], [0.38, 0.28, -0.6], [0.44, 0.6, -0.56], [0.34, 0.86, -0.5]], 0.05, 0.15),
      (p, k) => { k.set(look.body); mix(k, look.accent, smooth(0.8, 0.84, p.y)); }, undefined, 'tail');
    limbs(c, look.accent, col(look.accent, 0.97));
  },
};
