import { describe, expect, it } from 'vitest';
import { data, newGame, record, runUntil } from '../helpers';

describe('shots', () => {
  it('a shot ends when its members rest and frees them', () => {
    const g = newGame(1, { squad: ['capy'] });
    const log = record(g, ['shotEnd', 'wall']);
    g.launch('capy', 1, 0.3, 0.5);
    expect(g.shotActive).toBe(true);
    expect(runUntil(g, () => !g.shotActive, 8)).toBe(true);
    expect(log.filter((l) => l.name === 'shotEnd')).toHaveLength(1);
    expect(g.heroBody('capy')!.shotId).toBe(0);
    expect(log.some((l) => l.name === 'wall')).toBe(true);
  });

  it('overtime kicks in after maxTime on slippery ice and the shot still ends soon after', () => {
    const g = newGame(1, { squad: ['capy'], biome: 'quang_truong_bang' });
    const log = record(g, ['overtime', 'shotEnd']);
    g.launch('capy', 1, 0.17, 1);
    runUntil(g, () => !g.shotActive, 15);
    const ot = log.find((l) => l.name === 'overtime');
    expect(ot).toBeDefined();
    const end = log.find((l) => l.name === 'shotEnd')!.e as { duration: number };
    expect(end.duration).toBeGreaterThanOrEqual(data.balance.shot.maxTime);
    expect(end.duration).toBeLessThan(data.balance.shot.maxTime + 3);
  });

  it('launch is refused with no charges, for a hero already flying, for bad input', () => {
    const g = newGame(1);
    g.charges = 3;
    expect(g.launch('capy', 0, 0, 0.5)).toBe(false);
    expect(g.launch('capy', 1, 0, Number.NaN)).toBe(false);
    expect(g.launch('khong_co', 1, 0, 0.5)).toBe(false);
    expect(g.launch('capy', 1, 0, 0.5)).toBe(true);
    expect(g.launch('capy', 1, 0, 0.5)).toBe(false); // still in its shot
    expect(g.launch('banh_quy', 1, 0, 0.5)).toBe(true);
    expect(g.launch('hong_dao', 1, 0, 0.5)).toBe(true);
    expect(g.charges).toBe(0);
    const g2 = newGame(1);
    g2.charges = 0;
    expect(g2.launch('capy', 1, 0, 0.5)).toBe(false);
  });

  it('pause stops the sim and speed is capped', () => {
    const g = newGame(1, { squad: ['tia'] });
    g.launch('tia', 1, 0, 1);
    g.pause(true);
    const t = g.t;
    g.step(0.05);
    expect(g.t).toBe(t);
    g.pause(false);
    g.step(1 / 60);
    const b = g.heroBody('tia')!;
    expect(Math.hypot(b.vx, b.vz)).toBeLessThanOrEqual(data.balance.physics.maxSpeed + 1e-9);
  });

  it('bumpers boost heroes', () => {
    const g = newGame(1, { squad: ['capy'] });
    const h = g.heroBody('capy')!;
    const log = record(g, ['bumper']);
    h.x = 5.2 - 0.72 - 0.66 - 1.5; h.z = 2.85;
    g.launch('capy', 1, 0, 0.3);
    const pre = Math.hypot(h.vx, h.vz);
    runUntil(g, () => log.length > 0, 1);
    expect(log.length).toBeGreaterThan(0);
    expect(Math.hypot(h.vx, h.vz)).toBeGreaterThan(pre * 0.8);
  });
});
