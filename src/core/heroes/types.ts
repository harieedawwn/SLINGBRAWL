import type { GameEvents } from '../events';
import type { Body } from '../sim/types';

export type Params = Record<string, number | string | boolean>;
export const num = (p: Params, k: string, d = 0): number => (typeof p[k] === 'number' ? (p[k] as number) : d);

/** Where a bump skill fired: the contact point and the hero that struck. Launch skills get the launch point. */
export interface At { x: number; z: number; other?: Body }

/** Handlers a skill arms on a hero. They live until the hero's shot ends (`inShot`), `until` (game time) or `dead`. */
export interface Arm {
  heroBodyId: number;
  until: number;
  inShot: boolean;
  dead: boolean;
  onEnemyHit?: (e: GameEvents['enemyHit']) => void;
  onWall?: (e: GameEvents['wall']) => void;
  onBumper?: (e: GameEvents['bumper']) => void;
  onChain?: (e: GameEvents['chain']) => void;
  tick?: (dt: number) => void;
}
