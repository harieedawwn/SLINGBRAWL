import type { GameData } from '../../data/schema';
import { Rng } from '../sim/rng';
import type { RunStats } from './save';

/** YYYYMMDD of a calendar date (the player's local day). */
export function dateKey(d: Date): number { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

export interface DailySpec { key: number; seed: number; biome: string; squad: string[] }

/** Same key in, same squad, biome and seed out, on any machine. Squad = 3 starter heroes. */
export function dailySpec(data: GameData, key: number): DailySpec {
  const rng = new Rng(key >>> 0);
  const pool = data.heroes.filter((h) => h.starter).map((h) => h.id);
  const squad: string[] = [];
  while (squad.length < 3 && pool.length) squad.push(pool.splice(rng.int(pool.length), 1)[0] as string);
  const biomes = data.balance.run.biomes;
  return { key, seed: Math.imul(key, 0x9e3779b1) >>> 0, biome: biomes[rng.int(biomes.length)] as string, squad };
}

/** Personal-best score of a daily run. `waves` = waves cleared. */
export function dailyScore(data: GameData, waves: number, stats: RunStats, won: boolean): number {
  const s = data.balance.meta.dailyScore;
  return Math.round(waves * s.wave + stats.kills * s.kill + stats.bestChain * s.chain + (won ? s.win : 0));
}
