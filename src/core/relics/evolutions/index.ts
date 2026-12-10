import type { RelicEffect } from '../types';
import { blackHoleDoom } from './black_hole_doom';
import { bloodFrenzy } from './blood_frenzy';
import { blizzard } from './blizzard';
import { cloneDance } from './clone_dance';
import { fireSea } from './fire_sea';
import { stormChain } from './storm_chain';

/** One line per Tiến Hoá Cộng Hưởng (Hỗn Loạn). Merged into the relic registry. */
export const EVOLUTION_EFFECTS: Record<string, RelicEffect> = {
  black_hole_doom: blackHoleDoom,
  blizzard: blizzard,
  blood_frenzy: bloodFrenzy,
  clone_dance: cloneDance,
  fire_sea: fireSea,
  storm_chain: stormChain,
};
