import type { RelicDef } from '../../data/schema';
import type { EventName } from '../events';
import type { Game } from '../sim/game';
import { newMods, type HitMod } from './mods';
import { RELIC_EFFECTS } from './registry';
import { stackedParams, type RelicCtx } from './types';

/** Owns the relics of a run: installs their effects onto the game and takes them off again. */
export class RelicEngine {
  /** Distinct relic ids in pick order. */
  readonly owned: string[] = [];
  /** Max copies of one relic (3 in Chơi Thường, 99 in Hỗn Loạn). The run sets it from balance. */
  cap = 3;
  private readonly count = new Map<string, number>();
  private unsubs: (() => void)[] = [];
  private mine: HitMod[] = [];

  constructor(private readonly g: Game) {}

  has(id: string): boolean { return this.owned.includes(id); }
  stacksOf(id: string): number { return this.count.get(id) ?? 0; }
  /** Ids that cannot take another copy. */
  maxed(): string[] { return this.owned.filter((id) => this.stacksOf(id) >= this.capOf(this.g.data.relics.find((r) => r.id === id))); }
  /** Evolutions are held once; everything else up to the mode cap. */
  private capOf(def: RelicDef | undefined): number { return def?.evolution ? 1 : this.cap; }

  add(id: string): boolean {
    const def = this.g.data.relics.find((r) => r.id === id);
    if (!def || !RELIC_EFFECTS[def.effect] || this.stacksOf(id) >= this.capOf(def)) return false;
    if (!this.has(id)) this.owned.push(id);
    this.count.set(id, this.stacksOf(id) + 1);
    this.rebuild();
    const heal = def.params.pickHealPct;
    if (typeof heal === 'number') {
      const t = this.g.team;
      t.hp = Math.min(t.max, t.hp + Math.round((t.max * heal) / 100));
    }
    return true;
  }

  /** Back to an empty set. */
  clear(): void { this.owned.length = 0; this.count.clear(); this.rebuild(); }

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
      const stacks = this.stacksOf(id);
      const ctx: RelicCtx = {
        g, def, stacks,
        on: (hook, fn) => { this.unsubs.push(g.events.hook(hook, fn as never)); },
        sub: (type: EventName, fn) => { this.unsubs.push(g.events.on(type, fn as never)); },
        hitMod: (fn) => { this.mine.push(fn); g.hitMods.push(fn); },
      };
      (RELIC_EFFECTS[def.effect] as NonNullable<(typeof RELIC_EFFECTS)[string]>)(ctx, stackedParams(def, stacks));
    }
    g.applyHeroMods();
    this.syncMaxHp();
  }

  /** Team max HP = heroes + relic bonus; a higher max also heals by the difference. */
  private syncMaxHp(): void {
    const g = this.g; const t = g.team;
    let base = 0;
    for (const b of g.world.bodies) if (b.kind === 'hero') base += b.hp;
    if (base <= 0) return;
    const max = base + g.mods.maxHpAdd;
    if (max > t.max) t.hp += max - t.max;
    t.max = max; t.hp = Math.min(t.hp, max);
  }
}
