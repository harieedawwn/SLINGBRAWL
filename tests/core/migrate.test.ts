import { describe, expect, it } from 'vitest';
import { memoryStore, readProfile, readSave, SAVE_KEY, SAVE_VERSION, PROFILE_KEY } from '../../src/core/run';
import { data } from '../helpers';

const base = { seed: 5, squad: ['capy', 'shiba', 'mochi'], biome: 'quang_truong_bang', waveIdx: 2, phase: 'fight', coins: 40, relics: ['spring_pad', 'no_such_relic'], boost: {}, hp: 150, offers: [], rerolls: 0, restOffer: '', drafts: 2, stats: { kills: 3, bestChain: 2, time: 90 } };

describe('save migration to v3', () => {
  for (const v of [1, 2]) {
    it(`run save v${v} loads as v3 and keeps its progress`, () => {
      const s = memoryStore(); s.set(SAVE_KEY, JSON.stringify({ ...base, version: v, daily: { '20261209': 1 } }));
      const r = readSave(s)!;
      expect(SAVE_VERSION).toBe(3); expect(r.version).toBe(3);
      expect(r.coins).toBe(40); expect(r.waveIdx).toBe(2); expect(r.biome).toBe('quang_truong_bang');
      expect(JSON.stringify(r)).not.toContain('daily');
    });
    it(`profile v${v} loads, drops per-day data, clamps bad numbers`, () => {
      const s = memoryStore(); s.set(PROFILE_KEY, JSON.stringify({ version: v, xu: -9, owned: ['ghost'], equipped: {}, daily: { x: 1 }, dailyBest: 99, endlessBest: 4 }));
      const p = readProfile(s, data);
      expect(p.xu).toBe(0); expect(p.owned).toEqual([]); expect(JSON.stringify(p)).not.toContain('daily');
    });
  }
  it('unknown future version or garbage starts fresh', () => {
    const s = memoryStore(); s.set(SAVE_KEY, JSON.stringify({ ...base, version: 4 })); expect(readSave(s)).toBeNull();
    s.set(SAVE_KEY, 'not json'); expect(readSave(s)).toBeNull();
  });
});
