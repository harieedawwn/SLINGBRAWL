import { getData } from '../src/data';
import { createGame, type Game, type GameOptions } from '../src/core/sim';
import type { Body } from '../src/core/sim';
import type { GameEvents, EventName } from '../src/core/events';

export const data = getData();

export function newGame(seed = 1, opts: GameOptions = {}): Game {
  return createGame(data, seed, opts);
}

/** Collect every event of the given types (in order, with game time). */
export function record(game: Game, names: EventName[]): { name: EventName; t: number; e: unknown }[] {
  const log: { name: EventName; t: number; e: unknown }[] = [];
  for (const name of names) {
    game.events.on(name, ((e: GameEvents[EventName]) => { log.push({ name, t: game.t, e }); }) as never);
  }
  return log;
}

export function place(b: Body, x: number, z: number, vx = 0, vz = 0): void {
  b.x = x; b.z = z; b.vx = vx; b.vz = vz;
}

/** Step in 1/240 s slices for `seconds` of real time at timeScale 1. */
export function run(game: Game, seconds: number, dt = 1 / 240): void {
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) game.step(dt);
}

export function runUntil(game: Game, cond: () => boolean, maxSeconds: number, dt = 1 / 240): boolean {
  const n = Math.round(maxSeconds / dt);
  for (let i = 0; i < n; i++) {
    if (cond()) return true;
    game.step(dt);
  }
  return cond();
}

/** Three heroes in a row along z = 1.4 (clear of the hydrant), A left, C right. */
export function lineUp(game: Game, ids: [string, string, string]): [Body, Body, Body] {
  const [a, b, c] = ids.map((id) => game.heroBody(id)!) as [Body, Body, Body];
  place(a, -4.5, 1.4);
  place(b, -2.0, 1.4);
  place(c, 0.6, 1.4);
  return [a, b, c];
}
