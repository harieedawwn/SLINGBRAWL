import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('core purity', () => {
  const root = resolve(__dirname, '../../src/core');
  const all = files(root);

  it('has files to check', () => expect(all.length).toBeGreaterThan(5));

  it('imports nothing from view / ui / audio / platform / three / preact', () => {
    const bad = /from\s+['"][^'"]*(\/view3d|\/ui|\/audio|\/platform|three|preact)[^'"]*['"]/;
    const hits = all.filter((f) => bad.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('uses no DOM globals and no Math.random', () => {
    const bad = /\b(document|window|navigator|localStorage|requestAnimationFrame|performance\.now)\b|Math\.random|Date\.now/;
    const hits = all.filter((f) => bad.test(readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')));
    expect(hits).toEqual([]);
  });
});
