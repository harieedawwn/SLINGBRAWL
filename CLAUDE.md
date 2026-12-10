# SLINGBRAWL

3D action roguelite in the browser: drag-back slingshot a squad of 3 round animal heroes (Mochi-Orbs), bounce off walls like billiards, bump allies to trigger their skills and build chains. Landscape-only, phone first, same layout on PC. Game name is English (SLINGBRAWL); every other player-facing word is Vietnamese.

## Stack
Vite + TypeScript (strict) · Three.js (WebGL, Soft-Matte Vinyl look) · Preact for DOM UI only · zod for data validation · Vitest · Playwright (device checks) · GitHub Pages.

## Commands
- `npm ci` · `npm run dev` · `npm run build` · `npm run preview`
- `npm test -- --silent` (unit + data tests, must pass before every commit)
- `npm run typecheck`
- `node tools/check_devices.mjs http://localhost:4173/ --out shots --wait 3000` after `npm run preview` (UI phases)

## Code map
- `src/core/` — pure TS simulation, no DOM/Three imports. `sim/` (physics, shots+chain, time: slow-mo/hit-stop, rng), `combat/` (damage, team HP, statuses, wall-slam/domino), `enemies/` (AI state machines), `heroes/skills/` (1 file per skill effect), `relics/effects/` (1 file per effect), `run/` (waves, economy, draft, save, meta), `events.ts` (typed event bus).
- `src/data/*.json` — ALL numbers, content and stats. `src/data/schema.ts` validates them (zod).
- `src/locales/vi.json` — all UI text. Content names and description templates (`name`, `desc`, `blurb`) live in their data entry. Never hard-code Vietnamese strings in code.
- `src/view3d/` — reads core snapshots + events, draws. `actors/` (procedural models per recipe), `arena/` (per biome), `vfx/`, `juice.ts`.
- `src/audio/` — procedural Web Audio, listens to core events.
- `src/ui/` — HUD, screens, overlays (Preact). `src/platform/` — boot, fullscreen, orientation gate, PWA, storage.
- `reference/preview/` — approved prototype; port pieces from it (see its README). Never import from it.
- `docs/spec/*.md` — source of truth for rules; `docs/spec/v2/` = v2.0 owner spec (Vietnamese) + `DECISIONS.md` (wins on conflicts). `docs/DESIGN.md` — locked art direction. `docs/phases/` — work plan (done phases in `archive/`, one-liners in `docs/HISTORY.md`).
- `docs/reference/v2/*.jpg` — visual references only: never loaded at runtime, never a texture/sprite.
- Display names were renamed in v2 but ids were kept (`hem_chao_nong` = Chợ Đêm, `quang_truong_bang` = Sân Băng, `chao_gang` = Vua Chảo, `nguoi_tuyet_be_tong` = Quái Vật Lông Tuyết).

## Hard rules
- Core never imports view/ui/audio. View never mutates core state except through commands (`launch`, `select`, `pause`).
- Fixed-step sim (240 Hz substeps), seeded RNG only (no `Math.random` in core) so daily runs replay identically.
- New hero/enemy/relic/biome = 1 JSON entry (+1 effect file if the behaviour is new) + 1 registry line. No `if (id === ...)` in loops.
- Relics only act through hooks: onLaunch, onWallBounce, onTireBounce, onAllyBump, onEnemyHit, onEnemyKill, onInterrupt, onWallSlam, onWaveStart, onWaveEnd, onTeamDown, passive stat mods.
- Descriptions are templates (`{pct}`) filled from params, so numbers never drift from data.
- Soft-Matte Vinyl only. No Pixel HD, no post-processing stack, no SSAO/bloom passes.
- Phones: animate only transform/opacity, `var(--vh100)` not `100vh`, targets ≥ 44px, HUD never covers the court or its bumpers.
- Vietnamese copy follows `docs/spec/copy-vi.md` (plain, short, no AI-slop wording). Fonts: Baloo 2 (display), Be Vietnam Pro (UI), self-hosted.
- Third-party assets go in `assets/CREDITS.md` with license.

## Workflow
Phase files in `docs/phases/` carry Status/Needs/Touches/Model. Work only inside your phase's Touches. Bugs and wishes from the user land in `docs/INBOX.md`. Push straight to `main`; add `[deploy]` to the commit message only when the phase says `Deploy: yes`.

- No manual playtesting: proof is typecheck + tests + build + scripted Playwright. The owner tests on real devices.
- `.claude/` hook quiets `npm test/build/typecheck` output (full log path printed); grep that log, don't cat it. `QUIET_OFF=1` disables it.

## Compact instructions
Keep: current phase id + its Done-when checklist state, files changed, failing tests. Drop: file dumps, screenshots, old logs.
