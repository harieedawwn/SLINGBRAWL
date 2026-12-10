import { describe, expect, it } from 'vitest';
import { ComboPicker, COMBO_TIERS, tierOf } from '../src/audio/combo';
import { loadBuffer, type Loader } from '../src/audio/buffers';
import { PRESETS, bodySegments, dprCap, presetOf } from '../src/view3d/quality';

describe('graphics presets', () => {
  it('table values', () => {
    expect(PRESETS.map((p) => p.shadows)).toEqual([false, false, true]);
    expect(PRESETS.map((p) => p.pmrem)).toEqual([false, false, true]);
    expect(PRESETS[2]!.shadowSize).toBe(1024);
    expect(dprCap(0, true)).toBe(1); expect(dprCap(1, true)).toBe(1.25); expect(dprCap(2, true)).toBe(1.25);
    expect(dprCap(1, false)).toBe(1.75); expect(dprCap(0, false)).toBe(1);
    expect(bodySegments(true)).toEqual([16, 12]); expect(bodySegments(false)).toEqual([20, 16]);
    expect(presetOf(9)).toBe(PRESETS[2]); expect(presetOf(-3)).toBe(PRESETS[0]);
  });
});

describe('combo tiers', () => {
  it('maps chain to the highest reached milestone', () => {
    expect(COMBO_TIERS).toEqual([3, 5, 8, 12, 18]);
    expect([1, 2, 3, 4, 5, 7, 8, 12, 17, 18, 40].map(tierOf)).toEqual([-1, -1, 0, 0, 1, 1, 2, 3, 3, 4, 4]);
  });
  it('2 -> 5 in one step plays tier 2 only, and no tier twice per shot', () => {
    const p = new ComboPicker();
    expect(p.pick(2)).toBeNull();
    expect(p.pick(5)).toBe(1); // file combo_tier_2
    expect(p.pick(5)).toBeNull(); expect(p.pick(6)).toBeNull(); expect(p.pick(4)).toBeNull();
    expect(p.pick(8)).toBe(2);
    p.reset();
    expect(p.pick(3)).toBe(0);
  });
});

describe('bgm loader', () => {
  const io = (res: Partial<Awaited<ReturnType<Loader['fetch']>>> | Error, decode?: () => Promise<AudioBuffer>): Loader => ({
    fetch: async () => { if (res instanceof Error) throw res; return { ok: true, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(4), ...res }; },
    decode: decode ?? (async () => ({}) as AudioBuffer),
  });
  it('resolves null silently on 404, html fallback, network and decode errors', async () => {
    expect(await loadBuffer(io({ ok: false }), 'x')).toBeNull();
    expect(await loadBuffer(io({ headers: { get: () => 'text/html' } }), 'x')).toBeNull();
    expect(await loadBuffer(io(new Error('net')), 'x')).toBeNull();
    expect(await loadBuffer(io({}, async () => { throw new Error('bad'); }), 'x')).toBeNull();
  });
  it('returns the buffer when it decodes', async () => {
    const b = {} as AudioBuffer;
    expect(await loadBuffer(io({}, async () => b), 'x')).toBe(b);
  });
});
