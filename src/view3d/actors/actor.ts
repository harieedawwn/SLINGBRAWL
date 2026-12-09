import type * as THREE from 'three';
import type { FlashUniform } from '../materials';
import type { Jelly } from './jelly';

/** Face atlas cells shared by all recipes (3×2 for heroes; enemies use 0 = angry, 1 = shocked). */
export const EXPR = { idle: 0, blink: 1, aim: 2, fly: 3, hit: 4, happy: 5 } as const;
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
