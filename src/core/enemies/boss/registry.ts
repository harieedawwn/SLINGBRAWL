import type { BossDef } from '../../../data/schema';
import type { Combat } from '../../combat/combat';
import type { FireLane } from '../../events';
import type { Body } from '../../sim/types';
import type { EnemyAI } from '../ai';
import type { BossBrain } from './boss';

export type BossAttack = BossDef['phases'][number]['attacks'][number];

/** One boss attack kind that lives in its own file. boss.ts only looks kinds up here. */
export interface BossAttackImpl {
  /** Spots the wind-up aims at (puddles, lanes); runs once when the wind-up starts. */
  pick?(c: Combat, b: Body, a: BossAttack, br: BossBrain): { x: number; z: number }[];
  /** Extra telegraph data for the view. */
  lanes?(br: BossBrain): FireLane[] | undefined;
  /** Danger ring radius shown under the boss. */
  ring?(a: BossAttack, b: Body): number;
  /** Wind-up finished: do the thing and move the state machine on. */
  fire?(c: Combat, b: Body, st: EnemyAI, br: BossBrain): void;
  /** Every substep while the state is `attack` and this is the current attack. */
  run?(c: Combat, b: Body, st: EnemyAI, br: BossBrain, dt: number): void;
  /** Scales incoming damage to the boss (armor); runs for every hit while this boss is alive. */
  absorb?(c: Combat, b: Body, st: EnemyAI, br: BossBrain, dmg: number, chain: number, src: string): number;
  /** Every substep, whatever the boss is doing now (lingering effects). */
  tick?(c: Combat, br: BossBrain, dt: number): void;
}

export const BOSS_ATTACKS: Record<string, BossAttackImpl> = {};
