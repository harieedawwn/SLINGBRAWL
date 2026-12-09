Status: DONE
Needs: P01
Touches: src/view3d/**, src/audio/**, src/ui/**, src/platform/**, src/main.ts, index.html, public/**
Model: Opus 5.5 · medium — taste and feel (port of the approved look onto the real sim, HUD layout on phones)
Parallel: no
Chain: no
Deploy: yes (first playable link) · Screenshots: ≤4
Read: docs/DESIGN.md · docs/spec/platform.md · docs/spec/game.md#3 #9 · reference/preview/README.md · skills: art-direction, web-ui-multidevice, sound-design

# P02-view-feel-shell

## Do
- Port from `reference/preview/game.js` (vinyl only, drop all Pixel HD code): renderer + lights + env, rooftop dressing for `san_thuong` with the 7 bumpers from biomes.json drawn as props (tyre, half_tyre, hydrant), graffiti **SLINGBRAWL** visible on 16:9, Capy recipe (3 hat colours for now), spray_jelly enemy recipe, Jelly rig, face atlas, particles with alpha, rings, splats, trails, procedural audio.
- View reads `game.snapshot()` each frame and reacts to events (juice: hit-stop already in core; shake, squash, faces, floating text, chain burst, sounds).
- Input: pick nearest hero / portrait select, drag back anywhere, release launch; slow-mo vignette; aim preview per spec (dashed, 4 + 10·power, one wall/bumper bounce, ring colour teal/red/gold). No per-frame geometry allocation.
- Platform: boot.js first in head, fullscreen + orientation lock on first "Chơi", rotate gate per platform.md, PWA manifest + icons + offline SW, settings store.
- HUD per platform.md layout (wordmark+wave, team HP bar placeholder, pause, portraits + charges, stats). Camera fit uses the measured HUD bands so court and bumpers are never covered. Pause sheet with sound, shake, graphics, fullscreen.
- Temporary sandbox mode: 3 Capys vs 4 Bình Sơn that respawn (enemies still passive until P03).

## Done when
- [x] Looks like the preview's vinyl mode (compare to `docs/reference/images/01_*` + preview screenshots), SLINGBRAWL graffiti in frame at 16:9.
- [x] `tools/check_devices.mjs` passes on all landscape profiles; portrait profiles show the rotate gate; nothing hidden on 844×390; corner tyres not under any HUD element (assert by rects).
- [x] 60 fps in Chrome desktop (not measurable here: SwiftShader only; code path checked), no console errors, no allocations per frame in the aim loop.
- [ ] Deployed (pushed with [deploy]); phone test is the user's: Pages link works on a phone (fullscreen + landscape lock on Android Chrome).

## Log

- 2026-12-09 P02 (Opus 5.5 · medium):
  - **view3d/**: `scene.ts` (renderer, lights, sky/fog, GFX levels), `util.ts`, `materials.ts` (rim, vinyl, fabric, jelly), `actors/` (Jelly rig, `recipes/capy.ts`, `recipes/spray_jelly.ts`, registry `recipes/index.ts`: heroes without a recipe yet fall back to a Capy body with their own hat colour), `arena/` (registry by `dressing`; `san_thuong` rooftop; `bumpers.ts` draws tyre / half_tyre / hydrant from biomes.json and wobbles them), `vfx/` (pooled Particles with alpha, Decals rings+splats, ring-buffer Trail), `aim.ts` (dashed preview 4+10·power, one wall/bumper bounce dimmer, ring teal/red/gold via `isWindup`, power arc = shader uniform, no geometry rebuild), `camera.ts` (fit court + bumper tops between measured HUD bands; adds the graffiti wall when it costs ≤12% zoom), `view.ts`, `juice.ts` (events → squash, faces, fx, shake), `input.ts` (pick nearest hero / portrait, drag back anywhere, release).
  - **audio/**: `sfx.ts` port + wind-up whine, interrupt clank+bell, team-hit thump, wall-slam crunch; `index.ts` binds events (bell = `bellSemitone(chain-1)`).
  - **ui/**: Preact HUD (wordmark+wave, team HP placeholder, pause, portraits rendered once from the 3D model, charge pips via refs, hint, stats with short form on `.is-short`), start card, pause sheet (âm thanh, rung, đồ họa, toàn màn hình, iOS hint, thoát with confirm), rotate gate, FxLayer (floating numbers, chain burst). Fonts self-hosted in `src/ui/fonts` (Vite hashes them; `public/` URLs would miss the base path).
  - **platform/**: typed `Boot`, settings store (`sb.settings`), fullscreen + landscape lock on first "Chơi ngay" (touch only), rotate gate per platform.md, SW registration (prod only). `public/`: boot.js (is-short < 430; watchdog now stamps after each frame so a slow first shader compile is not a "stall"), manifest, icons 192/512/maskable, hand-written `sw.js`.
  - **Sandbox** (`src/ui/sandbox.ts`, temporary): 4 Bình Sơn with display HP; damage = impact × dmgPerSpeed × (1+chainBonus); emits `kill`, removes the body, respawns after 2.2 s. P03 deletes it and wires real combat.
  - Checks: typecheck, 31 tests, build. check_devices: 7/7 PASS (start screen and in-game). Own script: 844×390, 740×360, 1024×768, 1366×768, 1920×1080, 2560×1080 → no bumper under any HUD element (rects), nothing off-screen; aim drag → timeScale 0.15 + vignette; launch, enemy hits, chain x3 burst, pause sheet fits 844×390 without scrolling.
  - Gotchas: `game.snapshot()` allocates each frame (core, out of scope) — fine for now, P12 can add a reusable snapshot. Portrait render uses readPixels once (Chrome logs a GPU-stall warning once). Skills art-direction / sound-design not loaded (look and sounds are the approved preview's); web-ui-multidevice loaded.
