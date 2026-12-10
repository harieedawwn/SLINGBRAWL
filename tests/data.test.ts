import { describe, expect, it } from 'vitest';
import { DataError, fillTemplate, getData, loadData, RAW_DATA, templateParams } from '../src/data';

describe('data files', () => {
  it('all validate', () => {
    const d = getData();
    expect(d.heroes).toHaveLength(8);
    expect(d.enemies).toHaveLength(6);
    expect(d.bosses).toHaveLength(3);
    expect(d.biomes).toHaveLength(3);
    expect(d.relics).toHaveLength(42); // 36 cards + 6 evolutions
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

describe('v2 HP table', () => {
  const OLD: Record<string, number> = { binh_son: 60, bun_nhua: 90, golem_nap_thung: 110, phao_chay: 45, chai_tuong_ot: 70, banh_bao_hoi: 100 };
  it('normal enemies = old HP × 1.7 rounded to 5, bosses 1900 / 2600 / 3400', () => {
    const d = getData();
    for (const [id, old] of Object.entries(OLD)) {
      expect(d.enemies.find((e) => e.id === id)!.hp, id).toBe(Math.round((old * 1.7) / 5) * 5);
    }
    expect(d.bosses.map((b) => b.hp)).toEqual([1900, 2600, 3400]);
  });

  it('starters: every launch and bump pair is unique, and each has a weakness line', () => {
    const d = getData();
    const starters = d.heroes.filter((h) => h.starter);
    expect(starters).toHaveLength(6);
    const pairs = new Set(starters.map((h) => `${h.launch.effect}|${h.bump.effect}`));
    expect(pairs.size).toBe(6);
    expect(new Set(starters.map((h) => h.launch.effect)).size).toBe(6);
    expect(new Set(starters.map((h) => h.bump.effect)).size).toBe(6);
    for (const h of d.heroes) { expect(h.weak, h.id).toBeTruthy(); expect(h.weight, h.id).toBeTruthy(); }
  });
});
