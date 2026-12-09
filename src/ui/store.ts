import { useEffect, useState } from 'preact/hooks';

export interface HeroChip { id: string; name: string; img: string; busy: boolean }

export interface UiState {
  started: boolean;
  paused: boolean;
  rotate: boolean;
  fullscreen: boolean;
  selected: string;
  heroes: HeroChip[];
  wave: number; waveTotal: number;
  hp: number; hpMax: number;
  best: number; kills: number;
  hint: string;
  over: boolean;
}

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
