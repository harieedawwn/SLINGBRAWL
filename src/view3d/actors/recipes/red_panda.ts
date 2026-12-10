import { spot } from './faces';
import { T, cone, smooth, tube } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

const DARK = '#3a2018';
const RUST = '#7a2c14';

/** Red panda: cream face mask, dark legs, white-rimmed ears, big ringed tail. Wears headphones. */
export const redPanda: Species = {
  body: { sx: 0.6, sy: 0.62, sz: 0.57, pear: 0.1 },
  paintBody: (p, c, look) => {
    mix(c, DARK, Math.min(0.9, smooth(0.3, 0.18, p.y) * 0.9 + 0.5 * belly(p, 0.22, 0.26, 0.16)));
    const mask = p.z > 0 ? smooth(1.1, 0.85, Math.hypot(p.x / 0.3, (p.y - 0.515) / 0.1)) : 0;
    mix(c, look.accent, mask);
  },
  muzzle: { y: 0.5, sx: 0.19, sy: 0.11, sz: 0.15, color: 'accent' },
  face: {
    cy: 0.6, w: 0.98, h: 0.66, eyeX: 0.22, eyeY: 0.67, eyeR: 0.045, eye: 'bead', lid: '#1d130e',
    nose: 'dog', noseY: 0.555, mouth: 'w', mouthY: 0.5, blushX: 0.34, blushY: 0.57,
    marks: (d) => {
      for (const s of [-1, 1]) { spot(d, s * 0.21, 0.765, 0.045, 0.026, '#f6e7d8'); spot(d, s * 0.215, 0.6, 0.022, 0.05, RUST, s * 0.25); }
    },
  },
  hatTweak: { dz: -0.12 },
  parts: (c) => {
    const { kit, look, top } = c;
    for (const s of [-1, 1]) {
      kit.add('skin', cone(14), look.accent, T(s * 0.3, top - 0.16, -0.02, -0.05, 0, -s * 0.45, 0.13, 0.18, 0.07));
      kit.add('skin', cone(10), RUST, T(s * 0.295, top - 0.155, 0.04, -0.05, 0, -s * 0.45, 0.085, 0.13, 0.025));
    }
    kit.add('skin', tube([[0.18, 0.16, -0.44], [0.44, 0.26, -0.6], [0.56, 0.52, -0.56], [0.5, 0.76, -0.42]], 0.105, 0.3),
      (p, k) => { k.set(look.body); const st = Math.sin((p.y * 1.0 + Math.abs(p.x) * 0.6) * 26); if (st > 0.2) mix(k, RUST, 0.85); }, undefined, 'tail');
    limbs(c, DARK, DARK);
  },
};
