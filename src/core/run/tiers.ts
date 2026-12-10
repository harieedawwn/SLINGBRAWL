import type { Balance } from '../../data/schema';

/** Everything the difficulty tiers change. Tier n includes the effects of tiers 1..n. */
export interface TierMods {
  tier: number;
  enemyHpPct: number;
  extraEnemyPerWave: number;
  /** Added to the rest-stop heal (percentage points). */
  waveHealPct: number;
  bossSummons: boolean;
  enemyWalkPct: number;
  /** Negative = shorter warning before an attack. */
  telegraphPct: number;
  /** Rerolls already used when a draft opens (makes the next one dearer). */
  rerollsPerWave: number;
  enemyDmgPct: number;
  floorHazards: boolean;
}

export const MAX_TIER = 10;

export function tierMods(bal: Balance, tier: number): TierMods {
  const m: TierMods = {
    tier: 0, enemyHpPct: 0, extraEnemyPerWave: 0, waveHealPct: 0, bossSummons: false, enemyWalkPct: 0,
    telegraphPct: 0, rerollsPerWave: 0, enemyDmgPct: 0, floorHazards: false,
  };
  const top = Math.max(0, Math.min(MAX_TIER, Math.floor(tier)));
  m.tier = top;
  for (const t of bal.meta.tiers) {
    if (t.tier < 1 || t.tier > top) continue;
    const o = t as Record<string, unknown>;
    const n = (k: string): number => (typeof o[k] === 'number' ? (o[k] as number) : 0);
    m.enemyHpPct += n('enemyHpPct'); m.extraEnemyPerWave += n('extraEnemyPerWave'); m.waveHealPct += n('waveHealPct');
    m.enemyWalkPct += n('enemyWalkPct'); m.telegraphPct += n('telegraphPct'); m.rerollsPerWave += n('rerollsPerWave');
    m.enemyDmgPct += n('enemyDmgPct');
    if (o.bossSummons === true) m.bossSummons = true;
    if (o.floorHazards === true) m.floorHazards = true;
  }
  return m;
}

/** Xu multiplier for finishing a run on a tier. */
export function tierXuMul(bal: Balance, tier: number): number { return 1 + (bal.meta.tierXuPct * Math.max(0, tier)) / 100; }

/** Highest tier the player may start: opens after the first win, one step above the best cleared. */
export function tierSelectable(firstWin: boolean, tierMax: number): number { return firstWin ? Math.min(MAX_TIER, tierMax + 1) : 0; }
