Status: DONE
Needs: P10 P11
Touches: src/data/*.json, src/view3d/**, src/audio/**, src/ui/**
Model: Opus 5.5 · medium — tuning feel, difficulty curve and mix is taste
Parallel: no
Chain: no
Deploy: no · Screenshots: ≤4
Read: everything; docs/INBOX.md

# P12-polish-balance

## Do
- Balance pass with a headless bot that plays runs (random + greedy aim) to measure wave times, run length (target 12–15 min) and death waves. Adjust data only.
- Feel pass: hit-stop/shake/squash values, telegraph readability, sound mix, one CC0 music loop (credited), transitions, reduced-motion path.

## Done when
- [x] Bot report in docs/spec/notes.md; median run 12–15 min at tier 0 (13.1 min, 3 biomes summed).
- [x] User feedback in INBOX addressed (INBOX empty).

## Log
- Balance bot `tools/bot/balance_bot.test.ts` (own vitest config, not in `npm test`): random / greedy / human styles, real seconds incl. draft reading. Report + data changes in docs/spec/notes.md. Data: Golem shield 120°→90°, waves a bit fuller early, Hẻm w4 and Quảng Trường w4 lighter, Vua Bình Xịt HP 600→800, Chảo Gang + Người Tuyết hits 12/15→10/12. Human-bot wins 30/32, 23/32, 23/32.
- Tests chao_gang/nguoi_tuyet now read the boss dmg from data instead of hard-coded 12.
- Music: `src/audio/music.ts`, procedural 92 BPM loop written here (CC0, credited), own gain into the slow-mo low-pass, quiet while paused; new setting `music` (platform/settings.ts, one row in SettingsBody; locale key existed).
- Mix: same-cue gate in Sfx (windup 0.35 s, dash/spit 0.12 s, pop 0.05 s, hit 0.03 s) so 14 enemies do not stack; windup whine a bit softer.
- Telegraph: fill + lane darken with wind-up progress, last 25% blinks (per-slot materials).
- Transitions: screens fade 180 ms, sheets slide in 220 ms (transform/opacity). Reduced motion: global CSS collapse, no shake (already), no vibrate; vibrate also follows the shake setting.
- Gotchas: a run is still one biome in code (Run.finishRest wins at the first rest stop); spec says 3 biomes. Walking 3 biomes needs core/run + view arena swap -> new phase P12b. `shieldBlocksPct` in enemies.json is unused by combat. Hit-stop/shake values left as spec (no real-device feel test possible here).
- check_devices.mjs again hung after 3 devices (android-phone, phone-landscape, zalo-iphone written); settings sheet checked by hand at 844×390 and 740×360 (no overflow, buttons 44px, no console errors).
