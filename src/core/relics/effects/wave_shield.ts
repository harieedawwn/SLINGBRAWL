import type { RelicEffect } from '../types';
import { num } from '../types';

/** onWaveStart: the team gets `shield` armor. */
export const waveShield: RelicEffect = (c, p) => {
  c.on('onWaveStart', () => { c.g.team.shield += num(p, 'shield', 45); });
};
