import { T, col, sph } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

/**
 * Capybara: the round egg with a big blunt muzzle, small round ears low on the temples and a knit
 * beanie sitting above them (brim higher than the ear tops: they never cross). Stub tail.
 */
export const capy: Species = {
  body: { sx: 0.6, sy: 0.62, sz: 0.57, pear: 0.09 },
  paintBody: (p, c) => { mix(c, '#f2cf9e', 0.4 * belly(p, 0.27, 0.3, 0.24)); },
  muzzle: { y: 0.47, sx: 0.29, sy: 0.16, sz: 0.2, color: 'accent' },
  face: {
    cy: 0.56, w: 0.98, h: 0.66, eyeX: 0.255, eyeY: 0.675, eyeR: 0.044, eye: 'bead', lid: '#1d130e',
    nose: 'capy', noseY: 0.578, mouth: 'w', mouthY: 0.505, blushX: 0.345, blushY: 0.55,
  },
  // beanie brim at top - 0.2 (y ≈ 0.86), ears top out at y ≈ 0.78
  hatTweak: { dy: 0.07 },
  parts: (c) => {
    const { kit, look } = c;
    const ey = 0.7;
    for (const s of [-1, 1]) {
      const ex = s * (c.ring(ey)[0] - 0.02);
      kit.add('skin', sph(16), col(look.body, 0.68), T(ex, ey, -0.03, 0, 0, s * 0.5, 0.062, 0.078, 0.056), 'ear');
      kit.add('skin', sph(12), col(look.accent, 0.8), T(ex + s * 0.01, ey, 0.01, 0, 0, s * 0.5, 0.035, 0.05, 0.025));
    }
    kit.add('skin', sph(14), col(look.body, 0.9), T(0, 0.3, -c.ring(0.3)[1] + 0.02, 0, 0, 0, 0.07, 0.06, 0.06), 'tail');
    limbs(c, col(look.body, 0.94), col(look.body, 0.68));
  },
};
