/** Run save: written at wave starts, draft and rest stop, so a reload resumes at the start of the current wave or screen. */
/** 2 adds `biomeIdx` (the run walks 3 biomes); 3 marks the end of the per-day challenge. Versions 1 and 2 still load. */
export const SAVE_VERSION = 3;
export const SAVE_KEY = 'slingbrawl.run';

export interface RunStats { kills: number; bestChain: number; time: number }

export interface RunSave {
  version: number;
  seed: number;
  squad: string[];
  biome: string;
  /** 0-based wave inside the biome. */
  waveIdx: number;
  phase: 'fight' | 'draft' | 'rest';
  coins: number;
  relics: string[];
  /** Copies held per relic id (missing = 1 each; saves from before stacking). */
  stacks?: Record<string, number>;
  /** Hero id -> +% damage from the rest stop. */
  boost: Record<string, number>;
  hp: number;
  offers: string[];
  rerolls: number;
  restOffer: string;
  drafts: number;
  stats: RunStats;
  /** Difficulty tier of the run (0 = none). Optional so saves from before tiers still load. */
  tier?: number;
  /** Which biome of `balance.run.biomes` the run is in. Missing in version-1 saves: derived from `biome`. */
  biomeIdx?: number;
}

/** Storage the app injects (localStorage in the browser, a Map in tests). */
export interface SaveStore { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void }

export function memoryStore(): SaveStore {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); }, remove: (k) => { m.delete(k); } };
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Parse and migrate a stored save. Anything unknown or damaged returns null (start fresh). */
export function readSave(store: SaveStore): RunSave | null {
  const raw = store.get(SAVE_KEY);
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<RunSave> & { version?: number };
    if (o.version !== SAVE_VERSION && o.version !== 2 && o.version !== 1) return null;
    if (!isNum(o.seed) || !Array.isArray(o.squad) || !o.squad.every(isStr) || !isStr(o.biome) || !isNum(o.waveIdx)
      || (o.phase !== 'fight' && o.phase !== 'draft' && o.phase !== 'rest') || !isNum(o.coins) || !Array.isArray(o.relics)
      || !o.relics.every(isStr) || !isNum(o.hp) || !Array.isArray(o.offers) || !isNum(o.rerolls) || !o.stats) return null;
    return {
      version: SAVE_VERSION, seed: o.seed, squad: o.squad, biome: o.biome, waveIdx: o.waveIdx, phase: o.phase,
      coins: o.coins, relics: o.relics, stacks: o.stacks && typeof o.stacks === 'object' ? o.stacks : undefined, boost: o.boost && typeof o.boost === 'object' ? o.boost : {}, hp: o.hp,
      offers: o.offers.filter(isStr), rerolls: o.rerolls, restOffer: isStr(o.restOffer) ? o.restOffer : '',
      drafts: isNum(o.drafts) ? o.drafts : 0,
      biomeIdx: isNum(o.biomeIdx) ? Math.max(0, Math.floor(o.biomeIdx)) : undefined,
      tier: isNum(o.tier) ? Math.max(0, Math.min(10, Math.floor(o.tier))) : 0,
      stats: { kills: o.stats.kills ?? 0, bestChain: o.stats.bestChain ?? 1, time: o.stats.time ?? 0 },
    };
  } catch { return null; }
}

export function writeSave(store: SaveStore, s: RunSave): void { store.set(SAVE_KEY, JSON.stringify(s)); }
export function clearSave(store: SaveStore): void { store.remove(SAVE_KEY); }
