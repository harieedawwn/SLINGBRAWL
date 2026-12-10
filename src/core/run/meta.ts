import type { GameData } from '../../data/schema';
import type { EventBus } from '../events';
import type { SaveStore } from './save';

/** Progress that outlives a run: unlocked heroes, achievements, the Sổ tay (what the player has met) and lifetime counters. */
export const META_VERSION = 1;
export const META_KEY = 'slingbrawl.meta';

export interface MetaStats {
  kills: number; bestChain: number; wallSlams: number; interrupts: number; runs: number; revives: number; wins: number;
  chaosRuns: number; chaosWins: number; elites: number; maxStack: number; evolutions: number;
}
export interface MetaSave {
  version: number;
  heroes: string[];
  achievements: string[];
  /** Bosses ever beaten. */
  bosses: string[];
  seen: { heroes: string[]; enemies: string[]; relics: string[] };
  stats: MetaStats;
}
export interface MetaNews { kind: 'hero' | 'achievement'; id: string }

const emptyStats = (): MetaStats => ({ kills: 0, bestChain: 1, wallSlams: 0, interrupts: 0, runs: 0, revives: 0, wins: 0, chaosRuns: 0, chaosWins: 0, elites: 0, maxStack: 0, evolutions: 0 });
export const emptyMeta = (): MetaSave => ({
  version: META_VERSION, heroes: [], achievements: [], bosses: [], seen: { heroes: [], enemies: [], relics: [] }, stats: emptyStats(),
});

const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const nat = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);

/** Read and migrate a stored meta save. Damaged or unknown data starts empty. */
export function readMeta(store: SaveStore): MetaSave {
  const raw = store.get(META_KEY);
  if (!raw) return emptyMeta();
  try {
    const o = JSON.parse(raw) as Partial<MetaSave> | null;
    if (!o || typeof o !== 'object' || o.version !== META_VERSION) return emptyMeta();
    const st = (o.stats ?? {}) as Partial<MetaStats>; const seen = (o.seen ?? {}) as Partial<MetaSave['seen']>;
    const d = emptyStats();
    return {
      version: META_VERSION, heroes: strs(o.heroes), achievements: strs(o.achievements), bosses: strs(o.bosses),
      seen: { heroes: strs(seen.heroes), enemies: strs(seen.enemies), relics: strs(seen.relics) },
      stats: {
        kills: nat(st.kills, d.kills), bestChain: Math.max(1, nat(st.bestChain, 1)), wallSlams: nat(st.wallSlams, 0), interrupts: nat(st.interrupts, 0),
        runs: nat(st.runs, 0), revives: nat(st.revives, 0), wins: nat(st.wins, 0),
        chaosRuns: nat(st.chaosRuns, 0), chaosWins: nat(st.chaosWins, 0), elites: nat(st.elites, 0), maxStack: nat(st.maxStack, 0), evolutions: nat(st.evolutions, 0),
      },
    };
  } catch { return emptyMeta(); }
}

/** Listens to game events, keeps the meta save up to date and tells the UI what is new. Pure core; storage is injected. */
export class Meta {
  data: MetaSave;
  readonly news: MetaNews[] = [];
  /** Bumps on every change the UI shows. */
  version = 0;
  private dirty = false;
  private offs: (() => void)[] = [];

  constructor(private readonly gd: GameData, private readonly store: SaveStore) {
    this.data = readMeta(store);
    for (const h of gd.heroes) if (h.starter) this.seeHero(h.id, false);
  }

  /** Starter heroes plus everything unlocked. */
  isUnlocked(heroId: string): boolean {
    const h = this.gd.heroes.find((x) => x.id === heroId);
    return !!h && (h.starter || this.data.heroes.includes(heroId));
  }

  /** Listen to one game's events. Call again for a new game; the previous listeners are dropped. */
  attach(ev: EventBus): void {
    for (const o of this.offs) o();
    const bosses = new Set(this.gd.bosses.map((b) => b.id));
    this.offs = [
      ev.on('launch', (e) => this.seeHero(e.heroId)),
      ev.on('enemyHit', (e) => this.seeEnemy(e.enemyDef)),
      ev.on('kill', (e) => {
        this.seeEnemy(e.enemyDef); this.data.stats.kills++; if (e.elite) this.data.stats.elites++; this.touch();
        if (bosses.has(e.enemyDef) && !this.data.bosses.includes(e.enemyDef)) { this.data.bosses.push(e.enemyDef); this.checkUnlocks(); }
        this.checkAchievements();
      }),
      ev.on('chain', (e) => {
        if (e.chain > this.data.stats.bestChain) { this.data.stats.bestChain = e.chain; this.touch(); this.checkUnlocks(); this.checkAchievements(); }
      }),
      ev.on('wallSlam', () => { this.data.stats.wallSlams++; this.touch(); this.checkAchievements(); }),
      ev.on('interrupt', () => { this.data.stats.interrupts++; this.touch(); this.checkAchievements(); }),
      ev.on('skill', (e) => { if (e.effect === 'revive') { this.data.stats.revives++; this.touch(); this.checkAchievements(); } }),
    ];
  }

  /** Relics the player was offered or owns (Sổ tay). */
  noteRelics(ids: readonly string[]): void {
    let changed = false;
    for (const id of ids) if (id && !this.data.seen.relics.includes(id) && this.gd.relics.some((r) => r.id === id)) { this.data.seen.relics.push(id); changed = true; }
    if (changed) { this.touch(); this.checkAchievements(); }
  }

  /** A run finished. */
  runEnded(won: boolean, chaos?: { maxStack: number; evolutions: number }): void {
    const s = this.data.stats;
    s.runs++; if (won) s.wins++;
    if (chaos) {
      s.chaosRuns++; if (won) s.chaosWins++;
      s.maxStack = Math.max(s.maxStack, chaos.maxStack); s.evolutions = Math.max(s.evolutions, chaos.evolutions);
    }
    this.touch(); this.checkAchievements(); this.flush();
  }

  /** Newest first-time news, oldest first; empties the queue. */
  takeNews(): MetaNews[] { return this.news.splice(0); }

  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.store.set(META_KEY, JSON.stringify(this.data));
  }

  /** Progress text for an achievement: [have, need]. */
  progress(a: GameData['achievements'][number]): [number, number] {
    const s = this.data.stats;
    const have = a.kind === 'kills_total' ? s.kills : a.kind === 'best_chain' ? s.bestChain : a.kind === 'boss' ? (this.data.bosses.includes(a.boss ?? '') ? 1 : 0)
      : a.kind === 'relics_seen' ? this.data.seen.relics.length : a.kind === 'wall_slams' ? s.wallSlams : a.kind === 'interrupts' ? s.interrupts
        : a.kind === 'runs' ? s.runs : a.kind === 'chaos_runs' ? s.chaosRuns : a.kind === 'chaos_wins' ? s.chaosWins : a.kind === 'elites' ? s.elites
          : a.kind === 'max_stack' ? s.maxStack : a.kind === 'evolutions' ? s.evolutions : s.revives;
    return [Math.min(have, a.n), a.n];
  }

  private touch(): void { this.dirty = true; this.version++; }

  private seeHero(id: string, announce = true): void {
    if (!this.gd.heroes.some((h) => h.id === id) || this.data.seen.heroes.includes(id)) return;
    this.data.seen.heroes.push(id); if (announce) this.touch(); else this.dirty = true;
  }

  private seeEnemy(id: string): void {
    if (this.data.seen.enemies.includes(id)) return;
    this.data.seen.enemies.push(id); this.touch();
  }

  private checkUnlocks(): void {
    for (const h of this.gd.heroes) {
      const u = h.unlock;
      if (h.starter || !u || this.data.heroes.includes(h.id)) continue;
      const ok = u.kind === 'beat_boss' ? this.data.bosses.includes(u.boss) : this.data.stats.bestChain >= u.chain;
      if (!ok) continue;
      this.data.heroes.push(h.id); this.seeHero(h.id, false); this.news.push({ kind: 'hero', id: h.id }); this.touch(); this.flush();
    }
  }

  private checkAchievements(): void {
    for (const a of this.gd.achievements) {
      if (this.data.achievements.includes(a.id)) continue;
      const [have, need] = this.progress(a);
      if (have < need) continue;
      this.data.achievements.push(a.id); this.news.push({ kind: 'achievement', id: a.id }); this.touch(); this.flush();
    }
  }
}
