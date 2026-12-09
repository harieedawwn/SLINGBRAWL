import type { Skills } from './skills';
import type { Body } from '../sim/types';
import type { At, Params } from './types';
import { allySpeedBoost } from './skills/ally_speed_boost';
import { backstab } from './skills/backstab';
import { blastFirst } from './skills/blast_first';
import { curve } from './skills/curve';
import { delayedBomb } from './skills/delayed_bomb';
import { freezeNova } from './skills/freeze_nova';
import { frostTrail } from './skills/frost_trail';
import { immuneSlow } from './skills/immune_slow';
import { lightningLink } from './skills/lightning_link';
import { nextHitDouble } from './skills/next_hit_double';
import { noWallLoss } from './skills/no_wall_loss';
import { pierceFirst } from './skills/pierce_first';
import { pullEnemies } from './skills/pull_enemies';
import { shockwave } from './skills/shockwave';
import { slickZone } from './skills/slick_zone';
import { springPad } from './skills/spring_pad';

export type SkillEffect = (ctx: Skills, hero: Body, params: Params, at: At) => void;

/** One line per effect id used in heroes.json. */
export const SKILL_EFFECTS: Record<string, SkillEffect> = {
  pull_enemies: pullEnemies, shockwave, pierce_first: pierceFirst, ally_speed_boost: allySpeedBoost,
  curve, slick_zone: slickZone, backstab, next_hit_double: nextHitDouble, frost_trail: frostTrail,
  freeze_nova: freezeNova, no_wall_loss: noWallLoss, lightning_link: lightningLink, immune_slow: immuneSlow,
  spring_pad: springPad, blast_first: blastFirst, delayed_bomb: delayedBomb,
};
