/** Typed event bus. Core emits; view, audio, ui and relic hooks subscribe. Core never imports them. */

export type BodyKind = 'hero' | 'enemy' | 'boss';

export interface Point { x: number; z: number }

export interface GameEvents {
  /** A hero left the slingshot. */
  launch: { shotId: number; heroId: string; bodyId: number; x: number; z: number; dirX: number; dirZ: number; speed: number };
  /** Any body bounced off an arena wall. `speed` is the normal speed before the bounce. */
  wall: { bodyId: number; bodyKind: BodyKind; defId: string; shotId: number; x: number; z: number; nx: number; nz: number; speed: number };
  /** Any body bounced off a bumper (tyre, hydrant, lid, ...). */
  bumper: { bodyId: number; bodyKind: BodyKind; defId: string; shotId: number; kind: string; x: number; z: number; speed: number };
  /** Hero hit hero inside a shot. `striker` moved faster, `struck` fires its bump skill. */
  allyBump: { shotId: number; chain: number; striker: string; struck: string; strikerId: number; struckId: number; x: number; z: number; relSpeed: number };
  /** Chain counter went up (also fires for the first bump, chain = 2). */
  chain: { shotId: number; chain: number };
  /** A hero hit an enemy or boss. `shotId` is 0 when the hero is not in an active shot. */
  enemyHit: { shotId: number; chain: number; heroId: string; heroBodyId: number; enemyId: number; enemyDef: string; impact: number; x: number; z: number; nx: number; nz: number;
    /** Hero velocity right before the impact (head-on checks). */ hvx: number; hvz: number };
  /** Two enemies touched; relSpeed is the closing speed along the normal. */
  enemyContact: { aId: number; bId: number; relSpeed: number; x: number; z: number };
  kill: { shotId: number; enemyId: number; enemyDef: string; x: number; z: number; elite?: boolean };
  /** Damage dealt to an enemy; `src` says where it came from. */
  damage: { enemyId: number; enemyDef: string; dmg: number; x: number; z: number; crit: boolean; chain: number; src: DamageSrc };
  /** A shielded enemy blocked a frontal hit. */
  blocked: { enemyId: number; x: number; z: number };
  /** An enemy fired its attack (view: dash streak, spit, puff, blast). `r` = danger radius. */
  attack: { enemyId: number; enemyDef: string; kind: 'dash' | 'spit' | 'burst' | 'fuse' | 'puddles' | 'summon' | 'roll' | 'blast'; x: number; z: number; r: number };
  /** A hero knocked an enemy projectile away. */
  deflect: { projectileId: number; heroId: string; x: number; z: number };
  teamHit: { dmg: number; heroId: string; x: number; z: number };
  /** A boss started a wind-up; `points` are the spots it is aiming at (puddles, summons). */
  bossTelegraph: { enemyId: number; kind: string; points: Point[]; r: number; dur: number; lanes?: FireLane[] };
  /** Fire lanes went live: bands across the court (`axis` z = runs along x at z = c; x = runs along z at x = c). */
  bossFire: { enemyId: number; lanes: FireLane[]; dur: number };
  /** Ice armor went up (`on`) or broke / ran out. */
  bossArmor: { enemyId: number; on: boolean; x: number; z: number };
  /** A boss entered its next phase (1-based). */
  bossPhase: { enemyId: number; enemyDef: string; phase: number };
  windupStart: { enemyId: number; enemyDef: string };
  interrupt: { shotId: number; enemyId: number; enemyDef: string };
  wallSlam: { shotId: number; enemyId: number; dmg: number; speed: number };
  domino: { shotId: number; aId: number; bId: number; dmg: number; speed: number };
  /** One fixed substep (240 Hz). Relic effects with timers use it; nothing in the view should. */
  tick: { dt: number };
  waveStart: { biome: string; wave: number };
  waveEnd: { biome: string; wave: number };
  teamDown: { revived: boolean };
  /** A shot ended: all members rest. */
  shotEnd: { shotId: number; chain: number; duration: number; bounces: number };
  /** Shots left changed (spend, refund, new wave). */
  charge: { charges: number; reason: 'launch' | 'refund' | 'wave' };
  /** A shot was given back (floating +1 LƯỢT). `why` = which trigger. */
  shotRefund: { shotId: number; why: 'chain' | 'kills' | 'interrupt' | 'relic'; charges: number; x: number; z: number };
  /** An overdraft shot is leaving: the team paid `cost` real HP (shield ignored), this is overdraft shot `n` of the wave. */
  overdraft: { n: number; cost: number; hp: number; lethalSpared: boolean };
  /** Wave cleared with shots to spare. */
  par: { spare: number; coins: number; boss: boolean };
  /** Sim asked for a freeze of `seconds` real time. */
  hitStop: { seconds: number; kind: HitStopKind };
  overtime: { shotId: number };
  /** A hero skill fired (view: ring, line, zone decal). `x2,z2` = second point (links), `dur` = lifetime of the thing it made. */
  skill: { effect: string; slot: 'launch' | 'bump'; heroId: string; bodyId: number; shotId: number; x: number; z: number; r: number; x2?: number; z2?: number; dur?: number };
  /** An enemy got (or lost) a status from a skill. */
  status: { enemyId: number; kind: 'frozen' | 'slowed'; seconds: number; x: number; z: number };
}

export interface FireLane { axis: 'x' | 'z'; c: number; w: number }

export type DamageSrc = 'hit' | 'slam' | 'domino' | 'blast' | 'deflect' | 'skill' | 'ice_block';

export type HitStopKind = 'enemy' | 'ally' | 'big' | 'interrupt' | 'teamHit';

export type EventName = keyof GameEvents;

/** Relic hook name -> event that triggers it. `passive` has no event. */
export const HOOK_EVENT = {
  onLaunch: 'launch',
  onWallBounce: 'wall',
  onTireBounce: 'bumper',
  onAllyBump: 'allyBump',
  onEnemyHit: 'enemyHit',
  onEnemyKill: 'kill',
  onInterrupt: 'interrupt',
  onWallSlam: 'wallSlam',
  onWaveStart: 'waveStart',
  onWaveEnd: 'waveEnd',
  onTeamDown: 'teamDown',
} as const satisfies Record<string, EventName>;

export type HookName = keyof typeof HOOK_EVENT;

type Handler<K extends EventName> = (payload: GameEvents[K]) => void;

export class EventBus {
  private handlers: { [K in EventName]?: Handler<K>[] } = {};

  on<K extends EventName>(type: K, fn: Handler<K>): () => void {
    const list = (this.handlers[type] ??= []) as Handler<K>[];
    list.push(fn);
    return () => this.off(type, fn);
  }

  off<K extends EventName>(type: K, fn: Handler<K>): void {
    const list = this.handlers[type] as Handler<K>[] | undefined;
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }

  emit<K extends EventName>(type: K, payload: GameEvents[K]): void {
    const list = this.handlers[type] as Handler<K>[] | undefined;
    if (!list) return;
    for (const fn of [...list]) fn(payload);
  }

  /** Subscribe to the event behind a relic hook. */
  hook<H extends HookName>(hook: H, fn: Handler<(typeof HOOK_EVENT)[H]>): () => void {
    return this.on(HOOK_EVENT[hook], fn as Handler<EventName>);
  }

  clear(): void { this.handlers = {}; }
}
