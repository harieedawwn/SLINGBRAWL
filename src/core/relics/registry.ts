import type { RelicEffect } from './types';
import { aimMul } from './effects/aim_mul';
import { allySlide } from './effects/ally_slide';
import { bloodBattle } from './effects/blood_battle';
import { bounceMul } from './effects/bounce_mul';
import { chainRefund } from './effects/chain_refund';
import { coinMul } from './effects/coin_mul';
import { critChance } from './effects/crit_chance';
import { discount } from './effects/discount';
import { extraShots } from './effects/extra_shots';
import { fireTouch } from './effects/fire_touch';
import { firstBlast } from './effects/first_blast';
import { freeRerolls } from './effects/free_rerolls';
import { frostTouch } from './effects/frost_touch';
import { frozenBurst } from './effects/frozen_burst';
import { ghostPass } from './effects/ghost_pass';
import { ghostTwin } from './effects/ghost_twin';
import { giftBox } from './effects/gift_box';
import { gravityWell } from './effects/gravity_well';
import { heavyPush } from './effects/heavy_push';
import { hitMul } from './effects/hit_mul';
import { hitZap } from './effects/hit_zap';
import { homeToAlly } from './effects/home_to_ally';
import { killHeal } from './effects/kill_heal';
import { lastBastion } from './effects/last_bastion';
import { lightBody } from './effects/light_body';
import { maxHp } from './effects/max_hp';
import { shieldBurst } from './effects/shield_burst';
import { tether } from './effects/tether';
import { thorns } from './effects/thorns';
import { thunderBird } from './effects/thunder_bird';
import { thunderGod } from './effects/thunder_god';
import { tireBoost } from './effects/tire_boost';
import { tireShards } from './effects/tire_shards';
import { treasure } from './effects/treasure';
import { wallStack } from './effects/wall_stack';
import { wallZap } from './effects/wall_zap';
import { waveShield } from './effects/wave_shield';
import { EVOLUTION_EFFECTS } from './evolutions';

/** One line per effect id used in relics.json. A relic whose effect is missing here is not offered in drafts. */
export const RELIC_EFFECTS: Record<string, RelicEffect> = {
  aim_mul: aimMul,
  ally_slide: allySlide,
  blood_battle: bloodBattle,
  bounce_mul: bounceMul,
  chain_refund: chainRefund,
  coin_mul: coinMul,
  crit_chance: critChance,
  discount: discount,
  extra_shots: extraShots,
  fire_touch: fireTouch,
  first_blast: firstBlast,
  free_rerolls: freeRerolls,
  frost_touch: frostTouch,
  frozen_burst: frozenBurst,
  ghost_pass: ghostPass,
  ghost_twin: ghostTwin,
  gift_box: giftBox,
  gravity_well: gravityWell,
  heavy_push: heavyPush,
  hit_mul: hitMul,
  hit_zap: hitZap,
  home_to_ally: homeToAlly,
  kill_heal: killHeal,
  last_bastion: lastBastion,
  light_body: lightBody,
  max_hp: maxHp,
  shield_burst: shieldBurst,
  tether: tether,
  thorns: thorns,
  thunder_bird: thunderBird,
  thunder_god: thunderGod,
  tire_boost: tireBoost,
  tire_shards: tireShards,
  treasure: treasure,
  wall_stack: wallStack,
  wall_zap: wallZap,
  wave_shield: waveShield,
  ...EVOLUTION_EFFECTS,
};
