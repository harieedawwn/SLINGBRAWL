import { describe, expect, it } from 'vitest';
import { DataError, fillTemplate, getData, loadData, RAW_DATA, templateParams } from '../src/data';

describe('data files', () => {
  it('all validate', () => {
    const d = getData();
    expect(d.heroes).toHaveLength(8);
    expect(d.enemies).toHaveLength(6);
    expect(d.bosses).toHaveLength(3);
    expect(d.biomes).toHaveLength(3);
    expect(d.relics).toHaveLength(24);
  });

  it('every {param} in a desc exists in params', () => {
    const d = getData();
    const problems: string[] = [];
    const check = (where: string, desc: string, params: Record<string, unknown>) => {
      for (const p of templateParams(desc)) if (!(p in params)) problems.push(`${where}: {${p}}`);
    };
    for (const h of d.heroes) {
      check(`${h.id}.launch`, h.launch.desc, h.launch.params);
      check(`${h.id}.bump`, h.bump.desc, h.bump.params);
    }
    for (const r of d.relics) check(r.id, r.desc, r.params);
    expect(problems).toEqual([]);
  });

  it('fillTemplate fills known params and keeps unknown ones', () => {
    expect(fillTemplate('Tăng {pct}% lực nảy', { pct: 25 })).toBe('Tăng 25% lực nảy');
    expect(fillTemplate('{a} và {b}', { a: 1 })).toBe('1 và {b}');
    expect(templateParams('{x} {y} {x}')).toEqual(['x', 'y', 'x']);
  });

  it('a bad edit names the file, entry id and field', () => {
    const bad = structuredClone(RAW_DATA) as typeof RAW_DATA & { heroes: { heroes: { stats: { hp: unknown } }[] } };
    bad.heroes.heroes[2]!.stats.hp = 'nhiều';
    let msg = '';
    try { loadData(bad); } catch (e) { expect(e).toBeInstanceOf(DataError); msg = (e as Error).message; }
    expect(msg).toContain('heroes');
    expect(msg).toContain('hong_dao');
    expect(msg).toContain('stats.hp');
  });

  it('catches dangling references', () => {
    const bad = structuredClone(RAW_DATA) as typeof RAW_DATA & { biomes: { biomes: { waves: Record<string, unknown>[] }[] } };
    bad.biomes.biomes[0]!.waves[0] = { khong_ton_tai: 2 };
    expect(() => loadData(bad)).toThrow(/khong_ton_tai/);
  });
});
