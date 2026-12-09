import type { Balance } from '../../data/schema';

/**
 * Real-time -> sim-time conversion: slow-mo while aiming (lerped, capped in real seconds)
 * and a hit-stop freeze (longest request wins).
 */
export class TimeState {
  scale = 1;
  aiming = false;
  /** Real seconds spent aiming since aiming started. */
  aimReal = 0;
  /** Real seconds of freeze left. */
  hitStop = 0;

  constructor(private readonly cfg: Balance['time']) {}

  setAiming(on: boolean): void {
    if (on === this.aiming) return;
    this.aiming = on;
    this.aimReal = 0;
  }

  /** Queue a freeze. Overlapping requests do not add up; the longest wins. */
  requestHitStop(seconds: number): void {
    if (seconds > this.hitStop) this.hitStop = seconds;
  }

  /** Advance by `realDt` real seconds and return how many sim seconds to simulate. */
  advance(realDt: number): number {
    const slow = this.aiming && this.aimReal < this.cfg.slowmoMaxReal;
    if (this.aiming) this.aimReal += realDt;
    const target = slow ? this.cfg.slowmoScale : 1;
    this.scale += (target - this.scale) * (1 - Math.exp(-this.cfg.slowmoLerp * realDt));
    if (Math.abs(this.scale - target) < 1e-3) this.scale = target;
    let r = realDt;
    if (this.hitStop > 0) {
      const used = Math.min(this.hitStop, r);
      this.hitStop -= used;
      r -= used;
    }
    return r * this.scale;
  }
}
