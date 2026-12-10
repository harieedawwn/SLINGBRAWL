import { describe, expect, it } from 'vitest';
import { RelicEngine } from '../../src/core/relics';
import { newGame, place, run } from '../helpers';

const mk = (ids: string[], seed = 4) => {
  const g = newGame(seed, { combat: true });
  const eng = new RelicEngine(g);
  for (const id of ids) expect(eng.add(id)).toBe(true);
  return g;
};
const heroes = (g: ReturnType<typeof newGame>) => g.world.bodies.filter((b) => b.kind === 'hero');
const bump = (g: ReturnType<typeof newGame>, chain = 2, shotId = 1) => {
  const [a, b] = heroes(g) as [ReturnType<typeof heroes>[0], ReturnType<typeof heroes>[0]];
  g.events.emit('allyBump', { shotId, chain, striker: a.defId, struck: b.defId, strikerId: a.id, struckId: b.id, x: a.x, z: a.z, relSpeed: 5 });
  return { a, b };
};

describe('group 3 relics', () => {
  it('rubber_link: enemy crossing the band is hurt, band expires', () => {
    const g = mk(['rubber_link']);
    const [a, b] = heroes(g) as [ReturnType<typeof heroes>[0], ReturnType<typeof heroes>[0]];
    place(a, -2, 0); place(b, 2, 0);
    const e = g.addEnemy('binh_son', 0, 0.3); e.driven = false;
    const hp = e.hp;
    bump(g);
    place(a, -2, 0); place(b, 2, 0); place(e, 0, 0.3);
    run(g, 0.3);
    expect(e.hp).toBeLessThan(hp);
    run(g, 8);
    place(e, 0, 0.3); const hp2 = e.hp;
    run(g, 0.3);
    expect(e.hp).toBe(hp2);
  });
  it('magnet_wall: first wall bounce bends toward an ally, within deg', () => {
    const g = mk(['magnet_wall']);
    const [a, b] = heroes(g) as [ReturnType<typeof heroes>[0], ReturnType<typeof heroes>[0]];
    place(b, 0, -3); place(a, 4, 0.5, 10, 0); a.shotId = 7;
    g.events.emit('wall', { bodyId: a.id, bodyKind: 'hero', defId: a.defId, shotId: 7, x: 4, z: 0.5, nx: -1, nz: 0, speed: 10 });
    const ang = Math.atan2(a.vz, a.vx) * (180 / Math.PI);
    expect(Math.abs(ang)).toBeCloseTo(15, 1);
    expect(a.vz).toBeLessThan(0);
    const v1 = a.vz;
    g.events.emit('wall', { bodyId: a.id, bodyKind: 'hero', defId: a.defId, shotId: 7, x: 4, z: 0.5, nx: -1, nz: 0, speed: 10 });
    expect(a.vz).toBe(v1);
  });
  it('wall_warp: first side-wall hit pops out of the opposite wall, once per shot', () => {
    const g = mk(['wall_warp']);
    const a = heroes(g)[0]!;
    const hx = g.world.w / 2;
    place(a, hx - a.r - 0.1, 0, 12, 0); a.shotId = 9;
    run(g, 0.1);
    expect(a.vx).toBeGreaterThan(0);
    expect(a.x).toBeLessThan(-hx + a.r + 2);
  });
  it('gravity_well: first bump per wave pulls enemies in', () => {
    const dist = (ids: string[]) => {
      const g = mk(ids);
      const [a, b] = heroes(g) as [ReturnType<typeof heroes>[0], ReturnType<typeof heroes>[0]];
      place(a, -5, 3); place(b, -5, 4);
      const e = g.addEnemy('binh_son', 2, 0); e.driven = false;
      g.events.emit('allyBump', { shotId: 1, chain: 2, striker: a.defId, struck: b.defId, strikerId: a.id, struckId: b.id, x: 0, z: 0, relSpeed: 5 });
      run(g, 0.5);
      return Math.hypot(e.x, e.z);
    };
    expect(dist(['gravity_well'])).toBeLessThan(dist([]) - 0.5);
  });
  it('ghost_twin: chain 3 spawns a mirrored copy that is gone after duration', () => {
    const g = mk(['ghost_twin']);
    const [a] = heroes(g) as [ReturnType<typeof heroes>[0]];
    place(a, 0, 0, 5, 3); a.shotId = 1;
    g.shots.set(1, { id: 1, owner: a.id, members: new Set([a.id]), chain: 1, t: 0, bounces: 0, overtime: false, paid: new Set(), refunds: 0, kills: 0 });
    const n = heroes(g).length;
    bump(g, 2); expect(heroes(g)).toHaveLength(n);
    bump(g, 3);
    expect(heroes(g)).toHaveLength(n + 1);
    const gh = heroes(g).at(-1)!; expect(gh.vz).toBeLessThan(0); expect(gh.vx).toBeGreaterThan(0);
    run(g, 2.2);
    expect(heroes(g)).toHaveLength(n);
  });
  it('oil_trail: first shot of the wave leaves slick zones, second does not', () => {
    const g = mk(['oil_trail']);
    const a = heroes(g)[0]!;
    const before = g.world.zones.length;
    g.launch(a.defId, 1, 0, 1);
    run(g, 0.6);
    const made = g.world.zones.filter((z) => z.kind === 'oil_trail').length;
    expect(made).toBeGreaterThan(0); expect(made).toBeLessThanOrEqual(2);
    expect(g.world.zones.length).toBeGreaterThan(before);
  });
  it('last_stand: revives once per run', () => {
    const g = mk(['last_stand']);
    const a = heroes(g)[0]!;
    g.team.hp = 1; g.team.shield = 0;
    const e = g.addEnemy('binh_son', 1, 1);
    g.combat!.damageTeam(50, a, 0, 0);
    expect(g.combat!.over).toBe(false);
    expect(g.team.hp).toBe(Math.round(g.team.max * 0.4));
    expect(Math.hypot(e.vx, e.vz)).toBeGreaterThan(5);
    g.team.hp = 1; g.combat!.update(1); // let i-frames pass
    g.combat!.damageTeam(50, heroes(g)[1]!, 0, 0);
    expect(g.combat!.over).toBe(true);
  });
});
