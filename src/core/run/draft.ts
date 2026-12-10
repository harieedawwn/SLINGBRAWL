import type { Balance, RelicDef } from '../../data/schema';
import { RELIC_EFFECTS } from '../relics/registry';
import type { Rng } from '../sim/rng';

export type Rarity = RelicDef['rarity'];
const RARITIES: Rarity[] = ['common', 'rare', 'epic'];

/** Relics that can show up in a draft: their effect exists in the registry. */
export function draftable(relics: readonly RelicDef[]): RelicDef[] {
  return relics.filter((r) => RELIC_EFFECTS[r.effect] !== undefined && !r.evolution);
}

/** `count` distinct relics not in `exclude`, rarity picked by the biome weights. May return fewer when the pool runs dry. */
export function drawOffers(relics: readonly RelicDef[], weights: Balance['run']['rarityWeights'][string], exclude: readonly string[], count: number, rng: Rng, only?: Rarity): string[] {
  const pool = draftable(relics).filter((r) => !exclude.includes(r.id) && (!only || r.rarity === only));
  const out: string[] = [];
  while (out.length < count) {
    const left = pool.filter((r) => !out.includes(r.id));
    if (left.length === 0) break;
    const open = RARITIES.filter((k) => left.some((r) => r.rarity === k));
    const total = open.reduce((a, k) => a + weights[k], 0);
    let roll = rng.next() * total;
    let rarity = open[open.length - 1] as Rarity;
    for (const k of open) { roll -= weights[k]; if (roll < 0) { rarity = k; break; } }
    const of = left.filter((r) => r.rarity === rarity);
    out.push(rng.pick(of).id);
  }
  return out;
}

/** Price of the next reroll: (base + step x rerolls so far) x relic discount, never below 0. */
export function rerollCost(bal: Balance, used: number, mul = 1): number {
  const r = bal.run.reroll;
  return Math.max(0, Math.round((r.base + r.step * used) * mul));
}
