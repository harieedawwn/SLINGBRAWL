import type { EnemyAI } from '../enemies/ai';
import type { GameEvents } from '../events';

/** Passive stat modifiers relics write to. 1 = no change. The sim and combat read them; they never look at relic ids. */
export interface Mods {
  /** Wall and bumper bounce strength of heroes. */
  bounceMul: number;
  /** Speed an enemy keeps after a hero hit. */
  knockbackMul: number;
  /** Time between charge regens. */
  chargeRegenMul: number;
  coinMul: number;
  rerollMul: number;
  /** Hero drag (lower = longer glide). */
  heroFrictionMul: number;
  heroMassMul: number;
  /** Damage the shared team bar takes. */
  damageTakenMul: number;
  /** Extra seconds of stun on an interrupt. */
  stunAdd: number;
}

export function newMods(): Mods {
  return { bounceMul: 1, knockbackMul: 1, chargeRegenMul: 1, coinMul: 1, rerollMul: 1, heroFrictionMul: 1, heroMassMul: 1, damageTakenMul: 1, stunAdd: 0 };
}

export interface HitInfo { interrupt: boolean }
export interface HitResult { mul?: number; crit?: boolean }
/** Adjusts one direct hero -> enemy hit. Returned `mul` values multiply together. */
export type HitMod = (e: GameEvents['enemyHit'], st: EnemyAI, info: HitInfo) => HitResult | void;
