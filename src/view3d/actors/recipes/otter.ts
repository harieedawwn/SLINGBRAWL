import { T, col, sph } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

/** Otter: tall body, small round ears, big pale muzzle, flat tail. Wears the bolt headband. */
export const otter: Species = {
  body: { sx: 0.56, sy: 0.68, sz: 0.54, pear: 0.1 },
  paintBody: (p, c, look) => { mix(c, look.accent, 0.85 * belly(p, 0.32, 0.28, 0.3)); },
  muzzle: { y: 0.56, sx: 0.21, sy: 0.13, sz: 0.16, color: 'accent' },
  face: {
    cy: 0.67, w: 0.94, h: 0.64, eyeX: 0.2, eyeY: 0.735, eyeR: 0.042, eye: 'bead', lid: '#1d130e',
    nose: 'dog', noseY: 0.6, mouth: 'w', mouthY: 0.545, blushX: 0.3, blushY: 0.62, whiskers: '#5f7f9e',
  },
  parts: (c) => {
    const { kit, look, top } = c;
    for (const s of [-1, 1]) {
      kit.add('skin', sph(16), col(look.body, 0.9), T(s * 0.26, top - 0.16, -0.03, 0, 0, -s * 0.3, 0.075, 0.07, 0.05));
    }
    kit.add('skin', sph(24), col(look.body, 0.82), T(0, 0.07, -0.56, 0.2, 0, 0, 0.13, 0.045, 0.32), 'tail');
    limbs(c, col(look.body, 0.85), col(look.body, 0.78));
  },
};
