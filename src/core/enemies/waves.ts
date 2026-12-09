import type { Game } from '../sim/game';

/** Endless sandbox waves of the biome's enemies (P03). The real run loop with draft and bosses arrives in P06. */
export class SandboxWaves {
  wave = 0;
  private gap = 0.8;
  private active = false;

  constructor(private readonly g: Game, private readonly biome: string) {}

  reset(): void { this.wave = 0; this.gap = 0.8; this.active = false; }

  update(dt: number): void {
    const g = this.g;
    if (g.combat?.over) return;
    let alive = 0;
    for (const b of g.world.bodies) if (b.kind === 'enemy') alive++;
    if (alive > 0) return;
    if (this.active) {
      this.active = false; this.gap = 1.6;
      g.events.emit('waveEnd', { biome: this.biome, wave: this.wave });
    }
    this.gap -= dt;
    if (this.gap > 0) return;
    this.start();
  }

  private pool(): string[] {
    const ids = this.g.data.enemies.filter((e) => e.from === this.biome).map((e) => e.id);
    const w = this.wave;
    // Basic can first, then goo and firecrackers, golems from wave 3.
    return ids.filter((_, i) => i === 0 || (i === 1 && w >= 2) || (i === 3 && w >= 2) || (i === 2 && w >= 3));
  }

  private start(): void {
    const g = this.g; const bal = g.bal;
    this.wave++; this.active = true;
    g.events.emit('waveStart', { biome: this.biome, wave: this.wave });
    const count = Math.min(bal.run.maxEnemiesOnCourt, 2 + this.wave);
    const pool = this.pool();
    const hpMul = 1 + bal.run.hpScale.perWave * (this.wave - 1);
    const placed: { x: number; z: number }[] = [];
    for (let i = 0; i < count; i++) {
      const id = g.rng.pick(pool);
      const r = g.data.enemies.find((e) => e.id === id)?.radius ?? 0.6;
      let spot = { x: 3.5, z: 0 };
      for (let tries = 0; tries < 40; tries++) {
        const x = g.rng.range(0.2, g.world.w / 2 - r - 0.3);
        const z = g.rng.range(-g.world.d / 2 + r + 0.3, g.world.d / 2 - r - 0.3);
        const clear = g.world.bodies.every((b) => Math.hypot(b.x - x, b.z - z) > (b.kind === 'hero' ? 3 : 1.3))
          && placed.every((p) => Math.hypot(p.x - x, p.z - z) > 1.3)
          && g.world.bumpers.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + r + 0.4);
        spot = { x, z };
        if (clear) break;
      }
      placed.push(spot);
      g.addEnemy(id, spot.x, spot.z, hpMul);
    }
  }
}
