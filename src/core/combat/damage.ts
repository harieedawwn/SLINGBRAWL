import type { Balance } from '../../data/schema';
import { chainBonus } from '../sim/chain';

/** Hero -> enemy direct hit: round(impact x 2.5 x (1 + chain bonus) x mods). */
export function hitDamage(bal: Balance, impact: number, chain: number, mods = 1): number {
  return Math.max(1, Math.round(impact * bal.combat.dmgPerSpeed * (1 + chainBonus(bal.chain, chain)) * mods));
}

/** Knocked-back enemy hits a wall: (v - base) x perSpeed, chain bonus applies. */
export function slamDamage(bal: Balance, speed: number, chain: number): number {
  const w = bal.combat.wallSlam;
  return Math.max(1, Math.round((speed - w.base) * w.perSpeed * (1 + chainBonus(bal.chain, chain))));
}

/** Knocked-back enemy hits another enemy: (v - base) x perSpeed, chain bonus applies. */
export function dominoDamage(bal: Balance, speed: number, chain: number): number {
  const d = bal.combat.domino;
  return Math.max(1, Math.round((speed - d.base) * d.perSpeed * (1 + chainBonus(bal.chain, chain))));
}

/** True when a hit coming from direction (tx, tz) (unit vector from the enemy to the hero) lands on the shielded front arc. */
export function shieldBlocks(faceX: number, faceZ: number, tx: number, tz: number, arcDeg: number): boolean {
  const l = Math.hypot(faceX, faceZ) || 1;
  const cos = (faceX * tx + faceZ * tz) / l;
  return cos >= Math.cos((arcDeg / 2) * (Math.PI / 180));
}
