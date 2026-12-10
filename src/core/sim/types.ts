import type { BodyKind } from '../events';

export interface Body {
  id: number;
  kind: BodyKind;
  /** Hero id or enemy/boss id from data. */
  defId: string;
  x: number; z: number;
  vx: number; vz: number;
  r: number;
  mass: number;
  /** Wall restitution multiplier (hero `bounce` stat). */
  bounce: number;
  /** Launch speed multiplier (hero `speed` stat). */
  speed: number;
  /** Enemies: seconds left in knockback (AI suspended, full drag). */
  knock: number;
  /** Enemies: true while AI steers it; AI-driven bodies get no drag outside knockback. */
  driven: boolean;
  /** Active shot this body belongs to, 0 = none. */
  shotId: number;
  /** Enemies and bosses: hit points. Damage is applied by combat (P03); the sim only carries the number. */
  hp: number;
  /** Hỗn Loạn Quái Tinh Anh: bigger, tougher, pays double and drops a shot. */
  elite?: boolean;
}

export interface Bumper { kind: string; x: number; z: number; r: number; boost: number }

export interface Zone {
  id: number;
  kind: string;
  x: number; z: number; r: number;
  speedMul: number;
  frictionMul: number;
  /** Seconds left; Infinity for floor zones that belong to the biome. */
  life: number;
  /** Damage per second to heroes standing inside (hot sauce). */
  dps?: number;
}

export interface Shot {
  id: number;
  owner: number; // body id
  members: Set<number>; // body ids
  chain: number;
  t: number;
  bounces: number;
  overtime: boolean;
  /** Refund triggers already paid for this shot (chain / kills / interrupt) and how many shots it gave back. */
  paid: Set<'chain' | 'kills' | 'interrupt'>;
  refunds: number;
  kills: number;
}

export interface World {
  w: number; d: number;
  friction: number;
  bodies: Body[];
  bumpers: Bumper[];
  zones: Zone[];
}

export interface BodySnap {
  id: number; kind: BodyKind; defId: string;
  x: number; z: number; vx: number; vz: number; r: number;
  shotId: number; knock: number; hp: number;
  /** Enemies: skill statuses. */
  frozen?: boolean; slowed?: boolean;
  /** Enemies only: AI view state (telegraph, lane, stun). */
  ai?: AiSnap;
}

export interface AiSnap {
  state: 'approach' | 'windup' | 'attack' | 'recover' | 'cooldown' | 'stun';
  /** Wind-up progress 0..1 (fuse: burn progress). */
  p: number;
  fx: number; fz: number;
  /** Lane length in world units (0 = no lane) and danger radius around the body. */
  lane: number; ring: number;
  hpMax: number;
  kind: 'dash' | 'spit' | 'burst' | 'fuse' | 'puddles' | 'summon' | 'roll' | 'lanes' | 'blast';
  /** Bosses: 1-based phase number (0 = not a boss). */
  phase: number;
  /** The shielded front arc in degrees (0 = none). */
  shield: number;
}

export interface ProjectileSnap { id: number; x: number; z: number; r: number; def: string; deflected: boolean; ice?: boolean }
export interface TeamSnap { hp: number; max: number; shield: number; over: boolean }

export interface ShotSnap { id: number; owner: number; members: number[]; chain: number; t: number; bounces: number; overtime: boolean }

export interface Snapshot {
  tick: number;
  /** Game time in seconds (scaled by timeScale). */
  time: number;
  timeScale: number;
  hitStop: number;
  paused: boolean;
  aiming: boolean;
  selected: string;
  /** Shots left this wave (0 = overdraft: the next shot costs HP). */
  charges: number;
  /** HP the next shot will cost (0 while shots are left); `overdraftN` = overdraft shots taken this wave. */
  overdraft: number;
  arena: { w: number; d: number };
  bodies: BodySnap[];
  bumpers: Bumper[];
  zones: Omit<Zone, 'id'>[];
  shots: ShotSnap[];
  team: TeamSnap;
  projectiles: ProjectileSnap[];
  wave: number;
  rng: number;
}
