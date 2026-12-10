import { describe, expect, it } from 'vitest';
import type { Game } from '../../src/core/sim';
import { data, newGame, record, run } from '../helpers';

const bal = data.balance;
const mkRun = (seed = 3) => { const g = newGame(seed, { combat: true, run: true }); return { g, r: g.run! }; };
const addShot = (g: Game, id: number): void => {
  g.shots.set(id, { id, owner: 0, members: new Set(), chain: 1, t: 0, bounces: 0, overtime: false, paid: new Set(), refunds: 0, kills: 0 });
};
const kill = (g: Game, shotId: number): void => g.events.emit('kill', { shotId, enemyId: 1, enemyDef: 'binh_son', x: 0, z: 0 });

describe('shot budget', () => {
  it('follows the wave slot table and the boss row by biome, in both modes', () => {
    const { r } = mkRun();
    const t = bal.shots.budget;
    for (const mode of ['normal', 'chaos'] as const) {
      const rows = t[mode].waves;
      for (let w = 0; w < 4; w++) { r.waveIdx = w; r.biomeIdx = 0; expect(r.shotBudget(mode)).toBe(rows[w]); }
      for (let b = 0; b < 3; b++) { r.waveIdx = 4; r.biomeIdx = b; expect(r.shotBudget(mode)).toBe(t[mode].boss[b]); }
    }
    expect(t.normal.waves).toEqual([9, 9, 10, 11]);
    expect(t.normal.boss).toEqual([18, 20, 22]);
    expect(t.chaos.waves).toEqual([11, 11, 12, 13]);
    expect(t.chaos.boss).toEqual([20, 22, 24]);
  });

  it('a wave starts with its budget and the overdraft counter back at 0', () => {
    const { g } = mkRun();
    g.overdraftN = 2;
    run(g, 0.1, 1 / 60);
    expect(g.charges).toBe(9);
    expect(g.overdraftN).toBe(0);
  });
});

describe('refunds', () => {
  it('chain 3+, interrupt and 2 kills each pay +1, once per shot', () => {
    const g = newGame(1);
    g.charges = 0;
    const log = record(g, ['shotRefund']);
    addShot(g, 1);
    g.events.emit('chain', { shotId: 1, chain: 2 }); expect(g.charges).toBe(0);
    g.events.emit('chain', { shotId: 1, chain: 3 }); expect(g.charges).toBe(1);
    g.events.emit('chain', { shotId: 1, chain: 4 }); expect(g.charges).toBe(1);
    addShot(g, 2);
    g.events.emit('interrupt', { shotId: 2, enemyId: 5, enemyDef: 'binh_son' }); expect(g.charges).toBe(2);
    g.events.emit('interrupt', { shotId: 2, enemyId: 6, enemyDef: 'binh_son' }); expect(g.charges).toBe(2);
    addShot(g, 3);
    kill(g, 3); expect(g.charges).toBe(2);
    kill(g, 3); expect(g.charges).toBe(3);
    kill(g, 3); expect(g.charges).toBe(3);
    expect(log.map((l) => (l.e as { why: string }).why)).toEqual(['chain', 'interrupt', 'kills']);
  });

  it('caps at +2 per shot', () => {
    const g = newGame(1);
    g.charges = 0;
    addShot(g, 1);
    g.events.emit('chain', { shotId: 1, chain: 3 });
    g.events.emit('interrupt', { shotId: 1, enemyId: 5, enemyDef: 'binh_son' });
    kill(g, 1); kill(g, 1);
    expect(g.charges).toBe(bal.shots.refund.perShotCap);
    expect(g.refundShot(1, 'relic')).toBe(false);
  });

  it('ignores shots that already ended', () => {
    const g = newGame(1);
    g.charges = 0;
    g.events.emit('chain', { shotId: 77, chain: 5 });
    expect(g.charges).toBe(0);
  });
});

describe('par', () => {
  it('pays 15 Xu per spare shot, 20 on a boss wave', () => {
    const { g, r } = mkRun();
    run(g, 0.1, 1 / 60);
    const log = record(g, ['par']);
    g.charges = 4;
    const before = r.coins;
    (r as unknown as { waveCleared(): void }).waveCleared();
    expect(r.coins - before).toBe(60);
    expect(r.parBonus).toEqual({ spare: 4, coins: 60, boss: false });
    expect(log).toHaveLength(1);
    r.waveIdx = 4; g.charges = 3;
    const c2 = r.coins;
    (r as unknown as { waveCleared(): void }).waveCleared();
    expect(r.coins - c2).toBe(data.balance.run.coinsBoss + 60);
    expect(r.parBonus).toEqual({ spare: 3, coins: 60, boss: true });
  });

  it('no spare shots, no bonus', () => {
    const { g, r } = mkRun();
    run(g, 0.1, 1 / 60);
    g.charges = 0;
    (r as unknown as { waveCleared(): void }).waveCleared();
    expect(r.parBonus).toBeNull();
  });
});

describe('overdraft', () => {
  const squad = ['capy', 'banh_quy', 'hong_dao'];
  const mk = () => { const g = newGame(1, { combat: true, squad }); g.charges = 0; return g; };
  const free = (g: Game): void => { for (const b of g.world.bodies) if (b.kind === 'hero') b.shotId = 0; };

  it('costs 12 / 16 / 20 % of max HP, ignores the shield, shows the cost before the shot', () => {
    const g = mk();
    g.team.shield = 99;
    const max = g.team.max;
    const log = record(g, ['overdraft']);
    expect(g.snapshot().overdraft).toBe(Math.round(max * 0.12));
    const hp = [g.team.hp];
    for (const id of squad) { free(g); expect(g.launch(id, 1, 0, 0.1)).toBe(true); hp.push(g.team.hp); }
    expect(hp[0]! - hp[1]!).toBe(Math.round(max * 0.12));
    expect(hp[1]! - hp[2]!).toBe(Math.round(max * 0.16));
    expect(hp[2]! - hp[3]!).toBe(Math.round(max * 0.2));
    expect(g.team.shield).toBe(99);
    expect(log.map((l) => (l.e as { n: number }).n)).toEqual([1, 2, 3]);
  });

  it('a lethal cost leaves 1 HP once; the next overdraft shot at 1 HP ends the run', () => {
    const g = mk();
    g.team.hp = 5;
    expect(g.launch('capy', 1, 0, 0.1)).toBe(true);
    expect(g.team.hp).toBe(1);
    expect(g.combat!.over).toBe(false);
    free(g);
    g.launch('banh_quy', 1, 0, 0.1);
    expect(g.team.hp).toBe(0);
    expect(g.combat!.over).toBe(true);
  });

  it('the counter resets with the next wave budget', () => {
    const g = mk();
    g.launch('capy', 1, 0, 0.1); g.launch('banh_quy', 1, 0, 0.1);
    expect(g.overdraftN).toBe(2);
    g.setBudget(9);
    expect(g.overdraftN).toBe(0);
    expect(g.overdraftCost()).toBe(0);
    g.charges = 0;
    expect(g.overdraftCost()).toBe(Math.round(g.team.max * 0.12));
  });
});

describe('QA-1: wave 1 pressures an idle team', () => {
  it('team never launches for 10 s on Sân Thượng → team HP drops', () => {
    const g = newGame(5, { combat: true, run: true });
    run(g, 10, 1 / 60);
    expect(g.team.hp).toBeLessThan(g.team.max);
  });
});
