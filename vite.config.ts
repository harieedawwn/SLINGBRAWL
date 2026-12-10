import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** After the build: list every emitted file in the service worker so the game works offline after the first load. */
function precacheList() {
  return {
    name: 'sb-precache',
    apply: 'build' as const,
    closeBundle() {
      const dist = join(process.cwd(), 'dist');
      const files: string[] = [];
      const walk = (d: string): void => {
        for (const n of readdirSync(d)) {
          const f = join(d, n);
          if (statSync(f).isDirectory()) walk(f); else files.push(relative(dist, f).split('\\').join('/'));
        }
      };
      walk(dist);
      const list = files.filter((f) => f !== 'sw.js' && !f.endsWith('.map')).sort().map((f) => `./${f}`);
      const hash = createHash('sha1').update(list.join('|')).digest('hex').slice(0, 10);
      const swPath = join(dist, 'sw.js');
      const sw = readFileSync(swPath, 'utf8').replace('/*__PRECACHE__*/[]', JSON.stringify(list)).replace("/*__VERSION__*/'sb-dev'", `'sb-${hash}'`);
      writeFileSync(swPath, sw);
    },
  };
}

export default defineConfig({
  base: '/SLINGBRAWL/',
  plugins: [preact(), precacheList()],
  build: { target: 'es2022', sourcemap: false },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 120000,
  },
});
