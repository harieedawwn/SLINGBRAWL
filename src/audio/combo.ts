/** Combo milestones: chain 3 / 5 / 8 / 12 / 18 play combo_tier_1..5.mp3. No melody per +1 chain. */
export const COMBO_TIERS = [3, 5, 8, 12, 18] as const;

/** Index (0-4) of the highest milestone a chain has reached, -1 below 3. */
export function tierOf(chain: number): number {
  let r = -1;
  for (let i = 0; i < COMBO_TIERS.length; i++) if (chain >= COMBO_TIERS[i]!) r = i;
  return r;
}

/** Per shot: returns the tier to play for a new chain value, only when it is a tier not yet played this shot. */
export class ComboPicker {
  private played = -1;
  reset(): void { this.played = -1; }
  pick(chain: number): number | null {
    const t = tierOf(chain);
    if (t <= this.played) return null;
    this.played = t;
    return t;
  }
}
