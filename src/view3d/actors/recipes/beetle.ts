import { T, col, sph, tube } from './kit';
import { belly, limbs, mix, type Species } from './mochi';

/** Rhino beetle: round copper body, glossy split shell on the back, one big horn. No hat. */
export const beetle: Species = {
  body: { sx: 0.62, sy: 0.6, sz: 0.6, pear: 0.08 },
  paintBody: (p, c) => { mix(c, '#e7b47a', 0.55 * belly(p, 0.3, 0.3, 0.25)); },
  face: {
    cy: 0.58, w: 1.0, h: 0.62, eyeX: 0.22, eyeY: 0.63, eyeR: 0.056, eye: 'bead', lid: '#1d130e',
    nose: 'none', noseY: 0.55, mouth: 'smile', mouthY: 0.5, blushX: 0.34, blushY: 0.55,
  },
  parts: (c) => {
    const { kit, look, top } = c;
    for (const s of [-1, 1]) {
      kit.add('hard', sph(32), (p, k) => {
        k.set(look.accent);
        if (Math.abs(p.x) < 0.02) k.multiplyScalar(0.55);
      }, T(s * 0.165, 0.6, -0.13, -0.18, s * 0.1, 0, 0.33, 0.5, 0.46));
    }
    const hz = c.front(0, top - 0.16);
    kit.add('hard', tube([[0, top - 0.17, hz - 0.08], [0, top + 0.02, hz + 0.06], [0, top + 0.24, hz + 0.04], [0, top + 0.36, hz - 0.08]], 0.075, 0.78), look.accent);
    kit.add('hard', tube([[0, top + 0.17, hz + 0.05], [0.0, top + 0.24, hz + 0.14]], 0.025, 0.5), col(look.accent, 0.9));
    limbs(c, col(look.accent, 1.1), look.accent);
  },
};
