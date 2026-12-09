import type * as THREE from 'three';

export interface BumperView { x: number; z: number; r: number; kind: string; view: THREE.Object3D; s: number; sv: number }

export interface ArenaView {
  group: THREE.Group;
  bumpers: BumperView[];
  /** Extra world points the camera fit should try to keep in frame (e.g. the graffiti wall top). */
  showcase: { x: number; y: number; z: number }[];
  /** Wobble a bumper after a hit. */
  hit(index: number, speed: number): void;
  update(dt: number): void;
}
