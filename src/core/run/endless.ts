import type { Balance, GameData } from '../../data/schema';

/** Enemy HP multiplier for the n-th lap (0 = first) of Endless. */
export function endlessHpMul(bal: Balance, loop: number): number { return 1 + bal.meta.endlessHpPerLoop * Math.max(0, loop); }

/** Endless opens once every boss has fallen at least once. */
export function endlessUnlocked(data: GameData, bossesBeaten: readonly string[]): boolean {
  return data.bosses.every((b) => bossesBeaten.includes(b.id));
}

/** Endless score: waves survived (1-based wave number reached). */
export function endlessScore(loop: number, waveIdx: number, wavesPerBiome: number): number { return loop * wavesPerBiome + waveIdx + 1; }
