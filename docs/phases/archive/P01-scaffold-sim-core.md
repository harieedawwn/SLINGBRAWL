Status: DONE
Needs: —
Touches: package.json, vite.config.ts, tsconfig.json, index.html, .github/**, src/core/sim/**, src/core/events.ts, src/data/schema.ts, src/data/index.ts, tests/**
Model: Sonnet 5.5 · high — precise spec checked by tests, but physics/chain edge cases reward self-checking
Parallel: no
Chain: no
Deploy: no · Screenshots: ≤4
Read: docs/spec/game.md#2-simulation #3 #4 · docs/spec/data.md · CLAUDE.md

# P01-scaffold-sim-core

## Do
- Vite + TS strict + Vitest + Preact + zod + three@0.170 (npm). Scripts: dev, build, preview, test, typecheck. Vite `base: '/SLINGBRAWL/'`.
- GitHub Actions: build + test on every push to main; deploy to Pages only when the head commit message contains `[deploy]`.
- `src/data/schema.ts` + `src/data/index.ts`: zod schemas for every data file (version 2), typed exports, `fillTemplate()`. Test: all data validates; every `{param}` in a desc exists in params.
- `src/core/sim/`: world (bodies, bumpers, arena AABB, zones), fixed-step 240 Hz integrator with accumulator, drag with biome friction, walls, bumper boost, circle–circle impulses with per-pair restitution, overlap separation, **carry-through** for hero→enemy, speed cap, vStop.
- Shots: owner, members, chain counter with pair cooldown, overtime after 4 s / 15 bounces, end when all members rest. Charges + regen + refund at chain 3.
- Time: timeScale with slow-mo lerp + 2 s real cap, hit-stop queue (max wins). Seeded RNG (mulberry32), no Math.random in core.
- `events.ts`: typed bus with all hooks listed in CLAUDE.md plus view events (launch, wall, bumper, allyBump, enemyHit, kill, teamHit, windupStart, interrupt, wallSlam, domino).
- Public API: `createGame(data, seed)`, `game.step(realDt)`, `game.snapshot()`, commands `launch(heroId, dirX, dirZ, power)`, `select(heroId)`, `setAiming(bool)`, `pause(bool)`.

## Done when
- [x] `npm test` green: data validation, templates, 10 000 random shots fuzz (no NaN, nothing leaves the arena, every shot ends ≤ 4 s + overtime), 6 scripted chain cases, carry-through case, same seed + same commands ⇒ identical snapshot hash.
- [x] `npm run build` green; Actions workflow present (`.github/workflows/ci.yml`; first real run happens on push, not seen from here).
- [x] Core has zero imports from view/ui/audio/DOM (lint or test check).

## Log
- Scaffold: Vite 8 + TS 7 strict + Vitest 5 + Preact + zod 4 + three 0.170 pinned. `index.html` holds an inline stub script (no `src/main.ts`; P02 owns it and swaps the tag).
- `src/data/schema.ts`: zod per file + `crossCheck` (dangling ids) + `validateFile` errors name file / entry id / field. `index.ts`: `getData()`, `loadData(raw)`, `fillTemplate`, `templateParams`.
- `src/core/sim/`: `Game` class (`createGame(data, seed, {biome, squad})`), commands `launch/select/setAiming/pause`, `step(realDt)`, `snapshot()`, `hash()`. Helpers for P03+: `addEnemy`, `removeBody`, `addZone`, `requestHitStop`, `world`, `shots`, `events`.
- Step order per 240 Hz substep: drag+move -> pair collisions -> bumpers -> walls (walls last, so nothing leaves the arena).
- Enemies: drag only when `knock > 0` or `driven === false`. P03 AI must set `body.driven = true` and steer velocity itself. Hero->enemy contact with impact >= 1.6 sets `knock`, applies carry-through and emits `enemyHit` (damage numbers are P03). `enemyContact` event is the hook for domino.
- Chain: striker = faster hero before impact; `allyBump.struck` fires its bump skill. Refund once per shot. Hit-stop requested from sim (`enemy` / `ally` / `big` at chain >= 3).
- `HOOK_EVENT` in `events.ts` maps each relic hook to its event.
- Wall restitution for heroes = `restitution.wall x stats.bounce` (so Bo Dong 0.75 loses more); tune in P12.
- Tests: data (5), chain (7, six scripted cases), carry (3), time (4), shot (5), determinism (3), purity (3), fuzz 10 000 shots (~1.5 s; longest shot 6.0 s of 7 s allowed, chain up to 9). `npm test` ~3 s.
- Gotcha: default squad starts at x=-3.4; tests that place a hero by hand should use `squad: [oneHero]` so the others do not get hit.

