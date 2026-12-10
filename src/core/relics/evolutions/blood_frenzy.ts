import type { RelicEffect } from '../types';
import { num } from '../types';

/** Cuồng Huyết — a shot paid with HP hits ×`mul`; if it takes down `kills`+ enemies the team gets `backPct`% of that HP cost back. */
export const bloodFrenzy: RelicEffect = (c, p) => {
  let last = 0; let armed = 0; let cost = 0; let kills = 0;
  c.sub('launch', (e) => { last = e.shotId; });
  c.sub('overdraft', (e) => { armed = last; cost = e.cost; kills = 0; });
  c.sub('kill', (e) => { if (armed && e.shotId === armed) kills++; });
  c.sub('shotEnd', (e) => {
    if (e.shotId !== armed) return;
    if (kills >= num(p, 'kills', 2)) c.g.skills.heal((cost * num(p, 'backPct', 50)) / 100);
    armed = 0;
  });
  c.hitMod((e) => (armed && e.shotId === armed ? { mul: num(p, 'mul', 2) } : undefined));
};
