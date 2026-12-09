import type { RelicDef } from '../../data/schema';
import type { EventName } from '../events';
import type { Game } from '../sim/game';
import { newMods, type HitMod } from './mods';
import { RELIC_EFFECTS } from './registry';
import type { RelicCtx } from './types';

/** Owns the relics of a run: installs their effects onto the game and takes them off again. */
export class RelicEngine {
  readonly owned: string[] = [];
  private unsubs: (() => void)[] = [];
  private mine: HitMod[] = [];

  constructor(private readonly g: Game) {}

  has(id: string): boolean { return this.owned.includes(id); }

  add(id: string): boolean {
    const def = this.g.data.relics.find((r) => r.id === id);
    if (!def || !RELIC_EFFECTS[def.effect] || this.has(id)) return false;
    this.owned.push(id);
    this.rebuild();
    return true;
  }

  /** Back to an empty set. */
  clear(): void { this.owned.length = 0; this.rebuild(); }

  /** Remove every installed effect and install the owned ones again in order. */
  rebuild(): void {
    for (const u of this.unsubs) u();
    this.unsubs = [];
    const g = this.g;
    g.hitMods = g.hitMods.filter((m) => !this.mine.includes(m));
    this.mine = [];
    Object.assign(g.mods, newMods());
    g.shieldBreak.clear();
    for (const id of this.owned) {
      const def = g.data.relics.find((r) => r.id === id) as RelicDef;
      const ctx: RelicCtx = {
        g, def,
        on: (hook, fn) => { this.unsubs.push(g.events.hook(hook, fn as never)); },
        sub: (type: EventName, fn) => { this.unsubs.push(g.events.on(type, fn as never)); },
        hitMod: (fn) => { this.mine.push(fn); g.hitMods.push(fn); },
      };
      (RELIC_EFFECTS[def.effect] as NonNullable<(typeof RELIC_EFFECTS)[string]>)(ctx, def.params);
    }
    g.applyHeroMods();
  }
}
