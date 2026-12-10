import { backDamage } from './effects/back_damage';
import { bounceMul } from './effects/bounce_mul';
import { chainCrit } from './effects/chain_crit';
import { chainShield } from './effects/chain_shield';
import { chargeRegen } from './effects/charge_regen';
import { coinMul } from './effects/coin_mul';
import { frozenBurst } from './effects/frozen_burst';
import { giantFirst } from './effects/giant_first';
import { healTeam } from './effects/heal_team';
import { heavyBody } from './effects/heavy_body';
import { interruptBoost } from './effects/interrupt_boost';
import { killRefund } from './effects/kill_refund';
import { knockbackMul } from './effects/knockback_mul';
import { lightBody } from './effects/light_body';
import { ghostTwin } from './effects/ghost_twin';
import { gravityWell } from './effects/gravity_well';
import { homeToAlly } from './effects/home_to_ally';
import { oilTrail } from './effects/oil_trail';
import { revive } from './effects/revive';
import { tether } from './effects/tether';
import { wallWarp } from './effects/wall_warp';
import { wallBlast } from './effects/wall_blast';
import { wallStack } from './effects/wall_stack';
import { wallZap } from './effects/wall_zap';
import type { RelicEffect } from './types';

/** One line per effect id used in relics.json. A relic whose effect is missing here is not offered in drafts. */
export const RELIC_EFFECTS: Record<string, RelicEffect> = {
  bounce_mul: bounceMul, knockback_mul: knockbackMul, charge_regen: chargeRegen, heal_team: healTeam, coin_mul: coinMul,
  back_damage: backDamage, light_body: lightBody, heavy_body: heavyBody, chain_crit: chainCrit, wall_stack: wallStack,
  chain_shield: chainShield, frozen_burst: frozenBurst, wall_blast: wallBlast, interrupt_boost: interruptBoost,
  kill_refund: killRefund, giant_first: giantFirst, wall_zap: wallZap,
  tether, home_to_ally: homeToAlly, oil_trail: oilTrail, ghost_twin: ghostTwin, wall_warp: wallWarp, gravity_well: gravityWell, revive,
};
