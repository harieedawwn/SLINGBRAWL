import { describe, expect, it } from 'vitest';
import { chainBonus, bellSemitone } from '../../src/core/sim';
import { data, lineUp, newGame, place, record, run, runUntil } from '../helpers';

const SQUAD: [string, string, string] = ['capy', 'hong_dao', 'banh_quy'];

describe('chain', () => {
  it('1) hero hits an ally: chain 2, both join the shot, bump skill owner is the struck hero', () => {
    const g = newGame(1, { squad: SQUAD });
    const [a, b] = lineUp(g, SQUAD);
    const log = record(g, ['allyBump']);
    expect(g.launch('capy', 1, 0, 0.6)).toBe(true);
    runUntil(g, () => log.length > 0, 2);
    expect(log).toHaveLength(1);
    const ev = log[0]!.e as { chain: number; striker: string; struck: string; shotId: number };
    expect(ev.chain).toBe(2);
    expect(ev.striker).toBe('capy');
    expect(ev.struck).toBe('hong_dao');
    expect(a.shotId).toBe(ev.shotId);
    expect(b.shotId).toBe(ev.shotId);
  });

  it('2) A hits B, B hits C: chain 3 and one charge is refunded', () => {
    const g = newGame(1, { squad: SQUAD });
    g.charges = 3;
    lineUp(g, SQUAD);
    const log = record(g, ['allyBump', 'charge']);
    g.launch('capy', 1, 0, 0.8);
    expect(g.charges).toBe(2);
    runUntil(g, () => g.shots.size === 0, 8);
    const bumps = log.filter((l) => l.name === 'allyBump').map((l) => (l.e as { chain: number }).chain);
    expect(bumps.slice(0, 2)).toEqual([2, 3]);
    expect(log.some((l) => l.name === 'charge' && (l.e as { reason: string }).reason === 'refund')).toBe(true);
    expect(g.charges).toBe(3);
  });

  it('3) pair cooldown: a second contact inside 0.28 s does not count, one after it does', () => {
    const g = newGame(1, { squad: SQUAD });
    const [a, b] = lineUp(g, SQUAD);
    const log = record(g, ['allyBump']);
    g.launch('capy', 1, 0, 0.6);
    runUntil(g, () => log.length === 1, 2);
    const t0 = g.t;
    const redo = () => { place(b, -2.0, 1.4); place(a, b.x - (a.r + b.r) - 0.03, 1.4, 8, 0); };
    redo();
    run(g, 0.1);
    expect(g.t - t0).toBeLessThan(0.28);
    expect(log).toHaveLength(1);
    run(g, 0.3);
    redo();
    run(g, 0.1);
    expect(log).toHaveLength(2);
    expect((log[1]!.e as { chain: number }).chain).toBe(3);
  });

  it('4) closing speed under 2.2 does not chain', () => {
    const g = newGame(1, { squad: SQUAD });
    const [a, b] = lineUp(g, SQUAD);
    const log = record(g, ['allyBump']);
    g.launch('capy', 1, 0, 0.1);
    place(a, -2.0 - a.r - b.r - 0.05, 1.4, 1.5, 0);
    run(g, 0.5);
    expect(log).toHaveLength(0);
    expect(b.vx).toBeGreaterThan(0); // they still touched
  });

  it('5) heroes that belong to no shot never chain', () => {
    const g = newGame(1, { squad: SQUAD });
    const [a, b] = lineUp(g, SQUAD);
    const log = record(g, ['allyBump', 'chain']);
    place(a, -2.0 - a.r - b.r - 0.05, 1.4, 9, 0);
    run(g, 0.5);
    expect(log).toHaveLength(0);
    expect(b.x).toBeGreaterThan(-1.5); // it was shoved
  });

  it('6) refund happens once per shot; chain 4+ keeps counting', () => {
    const g = newGame(1, { squad: SQUAD });
    g.charges = 3;
    const [a, b] = lineUp(g, SQUAD);
    const log = record(g, ['chain', 'charge']);
    g.launch('capy', 1, 0, 0.8);
    runUntil(g, () => log.some((l) => l.name === 'chain' && (l.e as { chain: number }).chain === 3), 4);
    expect(g.charges).toBe(3);
    g.charges = 1;
    const t = g.t;
    runUntil(g, () => g.t - t > 0.35, 1);
    place(b, -2.0, 1.4);
    place(a, b.x - (a.r + b.r) - 0.03, 1.4, 9, 0);
    run(g, 0.2);
    const chains = log.filter((l) => l.name === 'chain').map((l) => (l.e as { chain: number }).chain);
    expect(Math.max(...chains)).toBeGreaterThanOrEqual(4);
    expect(g.charges).toBe(1);
  });

  it('chain bonus table and bell ladder', () => {
    const c = data.balance.chain;
    expect([1, 2, 3, 4, 9].map((n) => chainBonus(c, n))).toEqual([0, 0.3, 0.6, 1, 1]);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 12].map(bellSemitone)).toEqual([0, 2, 4, 7, 9, 12, 14, 16, 16]);
  });
});
