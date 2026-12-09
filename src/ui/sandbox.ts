import type { Game } from '../core/sim';
import { chainBonus } from '../core/sim';

/**
 * Temporary sandbox mode (P02 only): 4 Bình Sơn that take display damage and respawn.
 * Combat proper (damage, AI, kills) arrives in P03 and replaces this file.
 */
export class Sandbox {
  private readonly hp = new Map<number, number>();
  private readonly respawn: number[] = [];
  private readonly offs: (() => void)[] = [];
  kills = 0;
  best = 1;

  constructor(private readonly game: Game, private readonly enemyId: string, private readonly count: number,
    private readonly onDamage: (x: number, z: number, dmg: number, big: boolean) => void) {
    const spots = [[2.6, -1.8], [4.1, 0.8], [2.0, 2.0], [4.6, -2.6]] as const;
    for (let i = 0; i < count; i++) { const s = spots[i % spots.length]!; this.spawn(s[0], s[1]); }
    const bal = game.data.balance;
    this.offs.push(game.events.on('enemyHit', (e) => {
      if (!e.shotId || e.impact < bal.combat.minImpact) return;
      const left = this.hp.get(e.enemyId); if (left === undefined) return;
      const dmg = Math.round(e.impact * bal.combat.dmgPerSpeed * (1 + chainBonus(bal.chain, e.chain)));
      this.onDamage(e.x, e.z, dmg, e.chain >= 3);
      const now = left - dmg;
      if (now > 0) { this.hp.set(e.enemyId, now); return; }
      this.hp.delete(e.enemyId);
      const b = game.body(e.enemyId);
      this.kills++;
      game.events.emit('kill', { shotId: e.shotId, enemyId: e.enemyId, enemyDef: e.enemyDef, x: b?.x ?? e.x, z: b?.z ?? e.z });
      game.removeBody(e.enemyId);
      this.respawn.push(2.2);
    }));
    this.offs.push(game.events.on('chain', (e) => { this.best = Math.max(this.best, e.chain); }));
  }

  private spawn(x: number, z: number): void {
    const b = this.game.addEnemy(this.enemyId, x, z);
    this.hp.set(b.id, b.hp);
  }

  /** Free spot away from heroes and bumpers (view-side randomness; the sandbox is not part of replays). */
  private freeSpot(): [number, number] {
    const w = this.game.world;
    for (let tries = 0; tries < 40; tries++) {
      const x = (Math.random() - 0.5) * (w.w - 3); const z = (Math.random() - 0.5) * (w.d - 3);
      const clear = w.bodies.every((b) => Math.hypot(b.x - x, b.z - z) > (b.kind === 'hero' ? 3 : 1.4))
        && w.bumpers.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + 1.2);
      if (clear) return [x, z];
    }
    return [3, 0];
  }

  update(simDt: number): void {
    for (let i = this.respawn.length - 1; i >= 0; i--) {
      this.respawn[i]! -= simDt;
      if (this.respawn[i]! <= 0 && !this.game.shotActive) { this.respawn.splice(i, 1); const [x, z] = this.freeSpot(); this.spawn(x, z); }
    }
  }

  dispose(): void { this.offs.forEach((f) => f()); }
}
