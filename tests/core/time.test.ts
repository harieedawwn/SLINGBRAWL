import { describe, expect, it } from 'vitest';
import { data, newGame, run } from '../helpers';

describe('time', () => {
  it('slow-mo lerps to 0.15, holds at most 2 s real, then returns to 1 while aiming', () => {
    const g = newGame();
    g.setAiming(true);
    run(g, 0.5, 1 / 60);
    expect(g.time.scale).toBeCloseTo(data.balance.time.slowmoScale, 2);
    run(g, 1.7, 1 / 60);
    expect(g.time.scale).toBeGreaterThan(0.9);
    expect(g.time.aiming).toBe(true);
    g.setAiming(false);
    expect(g.time.scale).toBeGreaterThan(0.9);
  });

  it('game time advances at timeScale', () => {
    const g = newGame();
    g.setAiming(true);
    run(g, 0.5, 1 / 60);
    const t0 = g.t;
    run(g, 1, 1 / 60);
    expect(g.t - t0).toBeCloseTo(0.15, 1);
  });

  it('hit-stop freezes the sim and the longest request wins', () => {
    const g = newGame();
    g.requestHitStop('enemy');
    g.requestHitStop('big');
    g.requestHitStop('enemy');
    expect(g.time.hitStop).toBeCloseTo(data.balance.time.hitStop.big, 5);
    const t0 = g.t;
    run(g, 0.08, 1 / 60);
    expect(g.t - t0).toBeLessThan(0.01);
    run(g, 0.1, 1 / 60);
    expect(g.t - t0).toBeGreaterThan(0.05);
  });

  it('charges regen over game time and cap at max', () => {
    const g = newGame();
    expect(g.charges).toBe(3);
    g.launch('capy', 1, 0, 0.2);
    expect(g.charges).toBe(2);
    run(g, data.balance.charges.regen + 0.1, 1 / 60);
    expect(g.charges).toBe(3);
    run(g, 3, 1 / 60);
    expect(g.charges).toBe(3);
  });
});
