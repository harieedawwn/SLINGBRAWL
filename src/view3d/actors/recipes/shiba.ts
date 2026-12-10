import { spot } from './faces';
import { T, col, cone, smooth, tube } from './kit';
import { belly, ear, limbs, mix, type Species } from './mochi';

/** Shiba: cream cheeks and belly, pointed ears (out through the helmet's ear holes), curled tail. Wears the knight helmet + scarf from data. */
export const shiba: Species = {
  body: { sx: 0.6, sy: 0.62, sz: 0.57, pear: 0.09 },
  paintBody: (p, c, look) => {
    const cheek = p.z > 0 ? smooth(1.1, 0.8, Math.hypot((Math.abs(p.x) - 0.17) / 0.17, (p.y - 0.5) / 0.1)) : 0;
    mix(c, look.accent, Math.max(belly(p, 0.28, 0.3, 0.24), cheek));
  },
  muzzle: { y: 0.5, sx: 0.2, sy: 0.12, sz: 0.16, color: 'accent' },
  face: {
    cy: 0.6, w: 0.98, h: 0.66, eyeX: 0.22, eyeY: 0.665, eyeR: 0.045, eye: 'bead', lid: '#1d130e',
    nose: 'dog', noseY: 0.56, mouth: 'w', mouthY: 0.505, blushX: 0.33, blushY: 0.565,
    marks: (d) => { for (const s of [-1, 1]) spot(d, s * 0.2, 0.75, 0.035, 0.022, '#fff3e2'); },
  },
  parts: (c) => {
    const { kit, look, top } = c;
    for (const s of [-1, 1]) {
      ear(c, look.body, s * 0.3, top - 0.16, -0.02, -0.08, 0, -s * 0.6, 0.12, 0.3, 0.075);
      kit.add('skin', cone(10), col(look.accent, 0.95), T(s * 0.305, top - 0.145, 0.045, -0.08, 0, -s * 0.6, 0.07, 0.21, 0.025));
    }
    kit.add('skin', tube([[0, 0.28, -0.52], [0.08, 0.46, -0.66], [0.02, 0.6, -0.56], [-0.08, 0.54, -0.46]], 0.075, 0.2),
      (p, k) => { k.set(look.body); mix(k, look.accent, smooth(0.5, 0.56, p.y) * smooth(-0.5, -0.47, p.z)); }, undefined, 'tail');
    limbs(c, look.accent, look.accent);
  },
};
