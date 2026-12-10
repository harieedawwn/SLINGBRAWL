import type { CosmeticDef, GameData } from '../../data/schema';
import type { Rng } from '../sim/rng';
import type { SaveStore } from './save';
import { MAX_TIER, tierSelectable, tierXuMul } from './tiers';

/** Xu, cosmetics, tier progress and personal bests. Separate key from the run save and the meta save. */
export const PROFILE_VERSION = 1;
export const PROFILE_KEY = 'slingbrawl.profile';
const KEEP_DAYS = 30;

export type CosmeticCat = CosmeticDef['cat'];
export interface ProfileSave {
  version: number;
  xu: number;
  owned: string[];
  equipped: Record<CosmeticCat, string>;
  /** First win happened (opens tiers). */
  won: boolean;
  /** Highest tier cleared. */
  tierMax: number;
  /** Daily personal bests by YYYYMMDD (latest days only). */
  daily: Record<string, number>;
  dailyBest: number;
  endlessBest: number;
}
export interface PullResult { id: string; isNew: boolean; refund: number }
export type RunKind = 'normal' | 'daily' | 'endless';
export interface RunOutcome { kind: RunKind; tier: number; won: boolean; coins: number; score: number; dayKey?: number }

export const emptyProfile = (): ProfileSave => ({
  version: PROFILE_VERSION, xu: 0, owned: [], equipped: { hat: '', trail: '', impact: '' }, won: false, tierMax: 0, daily: {}, dailyBest: 0, endlessBest: 0,
});

const nat = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export function readProfile(store: SaveStore, data: GameData): ProfileSave {
  const raw = store.get(PROFILE_KEY);
  if (!raw) return emptyProfile();
  try {
    const o = JSON.parse(raw) as Partial<ProfileSave> | null;
    if (!o || typeof o !== 'object' || o.version !== PROFILE_VERSION) return emptyProfile();
    const ids = new Set(data.cosmetics.map((c) => c.id));
    const owned = Array.isArray(o.owned) ? [...new Set(o.owned.filter((x): x is string => typeof x === 'string' && ids.has(x)))] : [];
    const eq = (cat: CosmeticCat): string => {
      const id = o.equipped?.[cat];
      return typeof id === 'string' && owned.includes(id) && data.cosmetics.find((c) => c.id === id)?.cat === cat ? id : '';
    };
    const daily: Record<string, number> = {};
    if (o.daily && typeof o.daily === 'object') for (const [k, v] of Object.entries(o.daily)) if (/^\d{8}$/.test(k)) daily[k] = nat(v);
    return {
      version: PROFILE_VERSION, xu: nat(o.xu), owned, equipped: { hat: eq('hat'), trail: eq('trail'), impact: eq('impact') },
      won: o.won === true, tierMax: Math.min(MAX_TIER, nat(o.tierMax)), daily, dailyBest: nat(o.dailyBest), endlessBest: nat(o.endlessBest),
    };
  } catch { return emptyProfile(); }
}

export class Profile {
  data: ProfileSave;
  version = 0;
  constructor(private readonly gd: GameData, private readonly store: SaveStore) { this.data = readProfile(store, gd); }

  private save(): void { this.version++; this.store.set(PROFILE_KEY, JSON.stringify(this.data)); }

  get tierSelectable(): number { return tierSelectable(this.data.won, this.data.tierMax); }
  dailyToday(key: number): number { return this.data.daily[String(key)] ?? 0; }

  /** Book a finished run: Xu (more on higher tiers), tier clear, personal bests. Returns the Xu earned. */
  runEnded(o: RunOutcome): number {
    const d = this.data;
    const xu = Math.round(o.coins * (o.kind === 'normal' ? tierXuMul(this.gd.balance, o.tier) : 1));
    d.xu += xu;
    if (o.kind === 'normal' && o.won) { d.won = true; d.tierMax = Math.max(d.tierMax, o.tier); }
    if (o.kind === 'daily' && o.dayKey) {
      const k = String(o.dayKey);
      d.daily[k] = Math.max(d.daily[k] ?? 0, o.score); d.dailyBest = Math.max(d.dailyBest, o.score);
      const keys = Object.keys(d.daily).sort();
      for (const old of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete d.daily[old];
    }
    if (o.kind === 'endless') d.endlessBest = Math.max(d.endlessBest, o.score);
    this.save();
    return xu;
  }

  // ---------- Máy quay đồ ----------

  canPull(n: 1 | 5): boolean { const g = this.gd.balance.meta.gacha; return this.data.xu >= (n === 1 ? g.single : g.five); }

  /** Spend Xu and roll `n` cosmetics. Duplicates refund Xu. Returns null if too poor. */
  pull(n: 1 | 5, rng: Rng): PullResult[] | null {
    const g = this.gd.balance.meta.gacha;
    const cost = n === 1 ? g.single : g.five;
    if (this.data.xu < cost) return null;
    this.data.xu -= cost;
    const out: PullResult[] = [];
    for (let i = 0; i < n; i++) {
      const rar = this.rollRarity(rng);
      const pool = this.gd.cosmetics.filter((c) => c.rarity === rar);
      const c = pool[rng.int(pool.length)] as CosmeticDef;
      if (this.data.owned.includes(c.id)) { this.data.xu += g.duplicateRefund; out.push({ id: c.id, isNew: false, refund: g.duplicateRefund }); }
      else { this.data.owned.push(c.id); out.push({ id: c.id, isNew: true, refund: 0 }); }
    }
    this.save();
    return out;
  }

  private rollRarity(rng: Rng): 'common' | 'rare' | 'epic' {
    const w = this.gd.balance.meta.gacha.weights;
    const have = (r: 'common' | 'rare' | 'epic') => this.gd.cosmetics.some((c) => c.rarity === r);
    const tiers = (['common', 'rare', 'epic'] as const).filter(have);
    const total = tiers.reduce((a, r) => a + w[r], 0);
    let x = rng.next() * total;
    for (const r of tiers) { x -= w[r]; if (x < 0) return r; }
    return tiers[tiers.length - 1] as 'common' | 'rare' | 'epic';
  }

  /** Put an owned cosmetic on (replaces the one in its slot); equipping the worn one takes it off. */
  equip(id: string): boolean {
    const c = this.gd.cosmetics.find((x) => x.id === id);
    if (!c || !this.data.owned.includes(id)) return false;
    this.data.equipped[c.cat] = this.data.equipped[c.cat] === id ? '' : id;
    this.save();
    return true;
  }
}
