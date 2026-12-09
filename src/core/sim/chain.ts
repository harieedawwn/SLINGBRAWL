import type { Balance } from '../../data/schema';

/** Damage bonus (0.3 = +30%) for a chain counter. Index is clamped to the last table entry. */
export function chainBonus(chain: Balance['chain'], count: number): number {
  const i = Math.max(0, Math.min(Math.floor(count), chain.bonus.length - 1));
  return chain.bonus[i] ?? 0;
}

/** Pentatonic bell ladder: semitone offsets from C5 for chain steps 1..8 (C5 D5 E5 G5 A5 C6 D6 E6). */
export const BELL_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16] as const;
export function bellSemitone(chain: number): number {
  const i = Math.max(1, Math.min(chain, BELL_SEMITONES.length)) - 1;
  return BELL_SEMITONES[i] as number;
}
