Status: CLAIMED 2026-12-09T22:17Z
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
- [ ] `npm test` green: data validation, templates, 10 000 random shots fuzz (no NaN, nothing leaves the arena, every shot ends ≤ 4 s + overtime), 6 scripted chain cases, carry-through case, same seed + same commands ⇒ identical snapshot hash.
- [ ] `npm run build` green; Actions workflow present and passing.
- [ ] Core has zero imports from view/ui/audio/DOM (lint or test check).

## Log
