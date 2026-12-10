import { useEffect, useState } from 'preact/hooks';

export interface HeroChip { id: string; name: string; img: string; busy: boolean }

export type Screen = 'title' | 'hub' | 'squad' | 'collection' | 'trophies' | 'play';

/** A hero on the squad-select screen. */
export interface RosterItem { id: string; name: string; blurb: string; img: string; /** How to unlock it; '' = playable. */ lock: string }

/** One entry of the Sổ tay. Unmet entries keep `seen` false and show placeholders. */
export interface DexItem { id: string; name: string; desc: string; img: string; seen: boolean; rarity?: 'common' | 'rare' | 'epic' }
export interface DexView { heroes: DexItem[]; enemies: DexItem[]; relics: DexItem[] }
export interface TrophyItem { id: string; name: string; desc: string; have: number; need: number; done: boolean }

export interface BossView { name: string; hp: number; hpMax: number; phase: number; stunned: boolean }

export interface RelicView { id: string; name: string; desc: string; rarity: 'common' | 'rare' | 'epic'; rarityName: string }

/** What the run screens need; rebuilt only when `Run.version` changes. */
export interface RunView {
  phase: 'fight' | 'clear' | 'draft' | 'rest' | 'won' | 'lost';
  coins: number;
  boss: boolean;
  relics: RelicView[];
  offers: RelicView[];
  rerollCost: number;
  skipGold: number;
  restOffer: RelicView | null;
  restPrice: number;
  healPct: number;
  boostPct: number;
  stats: { wave: number; waveTotal: number; kills: number; bestChain: number; time: number; reward: number };
}

export interface UiState {
  screen: Screen;
  /** True while a run is on screen (screen === 'play'). */
  started: boolean;
  settingsOpen: boolean;
  roster: RosterItem[];
  dex: DexView;
  trophies: TrophyItem[];
  dexTab: 'heroes' | 'enemies' | 'relics';
  /** Heroes ticked on the squad screen. */
  pick: string[];
  boss: BossView | null;
  /** Boss name + intro line, shown for a few seconds at the start of the boss wave. */
  intro: { name: string; line: string } | null;
  installable: boolean;
  paused: boolean;
  rotate: boolean;
  fullscreen: boolean;
  selected: string;
  heroes: HeroChip[];
  wave: number; waveTotal: number;
  hp: number; hpMax: number;
  best: number; kills: number;
  hint: string;
  /** '' while playing; set (after a short delay on defeat) when the run ends. */
  result: '' | 'won' | 'lost';
  hasSave: boolean;
  run: RunView;
}

export const EMPTY_DEX: DexView = { heroes: [], enemies: [], relics: [] };

export const EMPTY_RUN: RunView = {
  phase: 'fight', coins: 0, boss: false, relics: [], offers: [], rerollCost: 0, skipGold: 0, restOffer: null, restPrice: 0, healPct: 0, boostPct: 0,
  stats: { wave: 0, waveTotal: 0, kills: 0, bestChain: 1, time: 0, reward: 0 },
};

type Fn = (s: UiState) => void;

/** Tiny observable for DOM UI. Only discrete changes go through here; per-frame values (charge pips, vignette) are set on refs. */
export class Store {
  private fns: Fn[] = [];
  constructor(public state: UiState) {}
  set(patch: Partial<UiState>): void {
    let changed = false;
    for (const k of Object.keys(patch) as (keyof UiState)[]) if (this.state[k] !== patch[k]) { changed = true; break; }
    if (!changed) return;
    this.state = { ...this.state, ...patch };
    for (const f of this.fns) f(this.state);
  }
  sub(f: Fn): () => void { this.fns.push(f); return () => { this.fns = this.fns.filter((x) => x !== f); }; }
}

export function useStore(store: Store): UiState {
  const [s, setS] = useState(store.state);
  // re-sync on subscribe: a set() between first render and this effect would otherwise be lost
  useEffect(() => { setS(store.state); return store.sub(setS); }, [store]);
  return s;
}
