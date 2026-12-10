# HANDOFF — SLINGBRAWL (manager chat → new manager chat)

## Context
- Repo: `harieedawwn/SLINGBRAWL` (public, branch `main`). Commit `043c86b` = P0 done by the manager.
- Game: 3D browser roguelite, drag-back slingshot a squad of 3 round animal heroes, billiard bounces, ally bumps build chains. Landscape-only, phone first, same HUD on PC. Name SLINGBRAWL; all other text Vietnamese.
- Stack: Vite + TS strict, Three.js r170 (npm), Preact (UI only), zod, Vitest, Playwright, GitHub Pages (deploy only on commits with `[deploy]`).
- User talks Vietnamese, wants short answers, tables for comparisons, "light tasks: just do them", ask only when blocked (with defaults). Uses Claude Code executors with one reusable XML prompt; a reviewer (Gemini) sometimes comments.

## What exists in the repo
- `CLAUDE.md` (rules, code map), `README.md`, `docs/DESIGN.md` (locked art direction), `docs/spec/{game,platform,data,copy-vi,notes}.md`, `docs/phases/P01…P13`, `docs/INBOX.md`, `assets/CREDITS.md`.
- `src/data/*.json` v2 (balance, heroes ×8 with skill effects + desc templates, enemies ×6 with attack state machines, bosses ×3, biomes ×3 with bumpers/waves, relics ×24 with params/templates/groups), `src/locales/vi.json`.
- `reference/preview/` = the approved single-file prototype split into game.js/style.css/shell.html/boot.js + README (what to port, what to drop, known bugs). `docs/reference/images/` = 8 concept images. `docs/source/` = original GDD/fallback/architecture docs (history only).
- `tools/check_devices.mjs` (7-device Playwright checker; Chromium at `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`, flags `--use-angle=swiftshader --enable-unsafe-swiftshader`).

## Decisions locked by the user
1. Soft-Matte Vinyl 3D only; Pixel HD removed.
2. Name SLINGBRAWL (title, wordmark, graffiti). UI in natural Vietnamese (copy-vi.md, no AI-slop wording).
3. Combat not "safe": telegraphed enemy attacks (wind-up 1–1.5 s) + interrupt crits; wall-slam + domino damage; less drag, heroes keep ≥55% speed through enemies; dashed aim preview with 1 bounce; mid-court bumpers; **one shared team HP bar**.
4. Fullscreen + landscape lock, rotate gate not tied to `.is-touch`, same full HUD everywhere (never hide panels), HUD never covers court or tyres; PWA.
5. Realtime + slow-mo aim. 6 starters + 2 unlocks, 24 relics, coins only, offline, web/PWA only. Biomes 4–5 and 2-player after 1.0.

## Current state
- v1.0.0 shipped (P01–P13, archived; see docs/HISTORY.md).
- v2.0 in progress: owner's kit in `docs/spec/v2/` (+ manager `DECISIONS.md`), refs in `docs/reference/v2/` (reference only), combo SFX in `public/audio/sfx/`. Plan P14–P20 in `docs/phases/`. Display renames + P13 "8 nhân vật" note already done by the manager.
- `.claude/` kit installed (Concise style, Read deny list, quiet build hook, Explore on Haiku, verify skill).
- Owner's usage is tight: only P19 runs on Opus; everything else Sonnet 5.5 medium, P20 high.

## User's likes / dislikes
- Likes: the vinyl Capy (beanie, faces, squash), rooftop light, balanced quality vs cost, honest notes on what was not tested on real devices.
- Never playtest manually; owner + Gemini test on real devices.
- Dislikes: "safe" gameplay, over-engineering, lots of Opus/high effort, layouts that differ between PC and phone, hidden HUD on short screens.

## Gotchas learned
- `vertexColors:true` material on geometry without colour attribute renders black.
- Instanced particles must fade alpha, not colour (else dark smoke).
- Face decal: build DecalGeometry with body at identity, then parent to the same rig node; merge body+muzzle so one decal covers both.
- Camera fit: binary-search distance on projected span, then `setViewOffset` to centre between measured HUD bands.
- Cloud sandbox blocks most hosts; npm/GitHub work. Fonts self-hosted from @fontsource.
- git remote warns "repository moved" (case of name) — push still lands on main.

## Next steps for the new manager
1. Answer the user's questions/feedback; triage `docs/INBOX.md` and executor reports.
2. Review each finished phase against its Done-when (pull, read the phase Log, spot-check screenshots/links), fix small things directly, adjust later phases if reality changed.
3. Keep the plan lean; update this HANDOFF when the chat gets long.
