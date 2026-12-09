import type { RelicDef } from '../../data/schema';
import type { EventName, GameEvents, HOOK_EVENT, HookName } from '../events';
import type { Game } from '../sim/game';
import type { HitMod } from './mods';

export type Params = Record<string, number | string | boolean>;
export const num = (p: Params, k: string, d = 0): number => (typeof p[k] === 'number' ? (p[k] as number) : d);

/** What an effect file gets when its relic is installed. Everything it subscribes to is removed again on rebuild. */
export interface RelicCtx {
  g: Game;
  def: RelicDef;
  /** Subscribe to the relic's own hook (the `hook` field in relics.json). */
  on<H extends HookName>(hook: H, fn: (e: GameEvents[(typeof HOOK_EVENT)[H]]) => void): void;
  /** Subscribe to a plain sim event the hooks do not cover (shot end, wave start bookkeeping). */
  sub<K extends EventName>(type: K, fn: (e: GameEvents[K]) => void): void;
  hitMod(fn: HitMod): void;
}

export type RelicEffect = (ctx: RelicCtx, params: Params) => void;
