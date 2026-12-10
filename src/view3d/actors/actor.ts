import type * as THREE from 'three';
import type { FlashUniform } from '../materials';
import type { Jelly } from './jelly';

/**
 * Face atlas cells shared by all hero recipes (4×2 atlas; enemies use 0 = angry, 1 = shocked).
 * aim = big ^▽^ smile while the player drags; overdraft = grim grin while aiming on a Máu shot;
 * victory = star eyes on a cleared wave.
 */
export const EXPR = { idle: 0, blink: 1, aim: 2, fly: 3, hit: 4, happy: 5, victory: 6, overdraft: 7 } as const;
export type ExprName = keyof typeof EXPR;

export interface Actor {
  root: THREE.Group;
  rig: Jelly;
  flash: FlashUniform;
  blob: THREE.Mesh;
  /** Main colour for splats and particles. */
  color: number;
  setExpr(i: number): void;
}
