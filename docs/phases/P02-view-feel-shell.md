Status: CLAIMED 2026-12-09 22:27 UTC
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
- [ ] Looks like the preview's vinyl mode (compare to `docs/reference/images/01_*` + preview screenshots), SLINGBRAWL graffiti in frame at 16:9.
- [ ] `tools/check_devices.mjs` passes on all landscape profiles; portrait profiles show the rotate gate; nothing hidden on 844×390; corner tyres not under any HUD element (assert by rects).
- [ ] 60 fps in Chrome desktop, no console errors, no allocations per frame in the aim loop.
- [ ] Deployed: Pages link works on a phone (fullscreen + landscape lock on Android Chrome).

## Log
