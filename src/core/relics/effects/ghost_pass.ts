import type { RelicEffect } from '../types';
import { num } from '../types';

/** onLaunch: for `span` s the hero flies through normal enemies (still hurting them). */
export const ghostPass: RelicEffect = (c, p) => {
  c.on('onLaunch', (e) => { c.g.skills.phase.set(e.bodyId, c.g.t + num(p, 'span', 0.45)); });
};
