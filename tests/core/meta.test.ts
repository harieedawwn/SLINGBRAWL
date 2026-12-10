import { describe, expect, it } from 'vitest';
import { memoryStore, Meta, META_KEY, readMeta } from '../../src/core/run';
import { data, newGame } from '../helpers';

const mk = () => { const store = memoryStore(); const m = new Meta(data, store); const g = newGame(1, { combat: true }); m.attach(g.events); return { store, m, g }; };

describe('meta', () => {
  it('starts with starters only; Gấu Trúc Đỏ unlocks at chain 5 and persists', () => {
    const { store, m, g } = mk();
    expect(m.isUnlocked('capy')).toBe(true);
    expect(m.isUnlocked('gau_do')).toBe(false);
    g.events.emit('chain', { shotId: 1, chain: 4 });
    expect(m.isUnlocked('gau_do')).toBe(false);
    g.events.emit('chain', { shotId: 1, chain: 5 });
    expect(m.isUnlocked('gau_do')).toBe(true);
    expect(m.takeNews().some((n) => n.kind === 'hero' && n.id === 'gau_do')).toBe(true);
    expect(m.takeNews()).toHaveLength(0);
    const again = new Meta(data, store);
    expect(again.isUnlocked('gau_do')).toBe(true);
    expect(again.data.achievements).toContain('chain_3');
  });
  it('Bọ Cánh Cứng unlocks when boss 3 falls; boss 1 does not', () => {
    const { m, g } = mk();
    g.events.emit('kill', { shotId: 1, enemyId: 1, enemyDef: 'vua_binh_xit', x: 0, z: 0 });
    expect(m.isUnlocked('bo_dong')).toBe(false);
    expect(m.data.achievements).toContain('boss_binh_xit');
    g.events.emit('kill', { shotId: 1, enemyId: 2, enemyDef: 'nguoi_tuyet_be_tong', x: 0, z: 0 });
    expect(m.isUnlocked('bo_dong')).toBe(true);
  });
  it('Sổ tay fills: enemies from kills, relics from offers; runs and kills count', () => {
    const { store, m, g } = mk();
    g.events.emit('kill', { shotId: 1, enemyId: 1, enemyDef: 'binh_son', x: 0, z: 0 });
    m.noteRelics(['spring_pad', 'nope', 'spring_pad']);
    expect(m.data.seen.enemies).toEqual(['binh_son']);
    expect(m.data.seen.relics).toEqual(['spring_pad']);
    expect(m.data.achievements).toContain('first_blood');
    m.runEnded(false); m.flush();
    expect(readMeta(store).stats.runs).toBe(1);
  });
  it('damaged or unknown saves start fresh', () => {
    const s = memoryStore(); s.set(META_KEY, '{oops');
    expect(readMeta(s).achievements).toEqual([]);
    s.set(META_KEY, JSON.stringify({ version: 99, heroes: ['x'] }));
    expect(readMeta(s).heroes).toEqual([]);
  });
  it('every achievement is reachable: boss ids and counts valid', () => {
    expect(data.achievements).toHaveLength(15);
    const m = new Meta(data, memoryStore());
    for (const a of data.achievements) expect(m.progress(a)[1]).toBe(a.n);
  });
});
