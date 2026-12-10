import type { Game } from '../sim/game';
import type { Rng } from '../sim/rng';

/** Hỗn Loạn elite roll: `pct`% chance, one seeded draw. */
export function rollElite(rng: Rng, pct: number): boolean { return rng.next() * 100 < pct; }

/** Spawns one wave from a biome's wave table: staggered entry, at most `maxEnemiesOnCourt` alive. */
export class WaveDirector {
  private queue: string[] = [];
  private hpMul = 1;
  private pending: string[][] = [];
  private pulseFirst = 0;
  private chaos = false;
  private gap = 0;
  private spawned = 0;
  active = false;

  constructor(private readonly g: Game) {}

  /** `spec` is a biome wave entry: enemy id -> count, or `{ boss }` (one boss, its own HP). */
  start(spec: Record<string, string | number>, hpMul: number, chaosMul = 0): void {
    const g = this.g;
    this.queue = []; this.pending = []; this.chaos = false;
    if (typeof spec.boss === 'string') {
      this.queue.push(spec.boss);
      for (const [id, n] of Object.entries(spec)) if (id !== 'boss') for (let i = 0; i < Number(n); i++) this.queue.push(id);
      hpMul = 1;
    } else {
      const mul = chaosMul > 0 ? chaosMul : 1;
      for (const [id, n] of Object.entries(spec)) for (let i = 0, k = Math.max(1, Math.round(Number(n) * mul)); i < k; i++) this.queue.push(id);
      // Stable shuffle from the game rng so the same seed replays the same entry order.
      for (let i = this.queue.length - 1; i > 0; i--) {
        const j = g.rng.int(i + 1);
        [this.queue[i], this.queue[j]] = [this.queue[j] as string, this.queue[i] as string];
      }
    }
    if (chaosMul > 0 && typeof spec.boss !== 'string') {
      // Hỗn Loạn: the crowd comes in `pulses` waves so the court never jams.
      this.chaos = true;
      const n = g.bal.chaos.pulses; const size = Math.ceil(this.queue.length / n);
      const all = this.queue; this.queue = all.slice(0, size); this.pulseFirst = this.queue.length;
      for (let i = size; i < all.length; i += size) this.pending.push(all.slice(i, i + size));
    }
    this.hpMul = hpMul; this.gap = 0.3; this.spawned = 0; this.active = true;
  }

  get done(): boolean { return this.active && this.queue.length === 0 && this.pending.length === 0 && this.alive() === 0; }
  get total(): number { return this.spawned + this.queue.length + this.pending.reduce((a, p) => a + p.length, 0); }

  alive(): number { let n = 0; for (const b of this.g.world.bodies) if (b.kind !== 'hero') n++; return n; }

  update(dt: number): void {
    const g = this.g;
    if (this.active && this.queue.length === 0 && this.pending.length > 0 && this.alive() <= Math.floor(this.pulseFirst * g.bal.chaos.pulseAt)) {
      this.queue = this.pending.shift() as string[]; this.gap = 0.3;
    }
    if (!this.active || this.queue.length === 0) return;
    this.gap -= dt;
    if (this.gap > 0 || this.alive() >= g.bal.run.maxEnemiesOnCourt) return;
    this.gap = 0.35;
    const id = this.queue.shift() as string;
    const boss = g.data.bosses.find((e) => e.id === id);
    if (boss) { this.spawned++; g.addEnemy(id, g.world.w / 2 - boss.radius - 1.6, 0, 1); return; }
    const r = g.data.enemies.find((e) => e.id === id)?.radius ?? 0.6;
    const placed = g.world.bodies.filter((b) => b.kind !== 'hero');
    let spot = { x: g.world.w / 2 - r - 0.5, z: 0 };
    for (let tries = 0; tries < 40; tries++) {
      const x = g.rng.range(0.2, g.world.w / 2 - r - 0.3);
      const z = g.rng.range(-g.world.d / 2 + r + 0.3, g.world.d / 2 - r - 0.3);
      spot = { x, z };
      const clear = g.world.bodies.every((b) => Math.hypot(b.x - x, b.z - z) > (b.kind === 'hero' ? 3 : b.r + r + 0.2))
        && placed.every((p) => Math.hypot(p.x - x, p.z - z) > 1.3)
        && g.world.bumpers.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + r + 0.4);
      if (clear) break;
    }
    this.spawned++;
    g.addEnemy(id, spot.x, spot.z, this.hpMul, this.chaos && rollElite(g.rng, g.bal.chaos.eliteChance));
  }
}
