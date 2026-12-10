Status: DONE
Needs: P08 P09
Touches: src/core/run/{tiers,daily,endless}*, src/ui/screens/{gacha,daily,tiers}*, src/view3d/actors/cosmetics/**
Model: Sonnet 5.5 · medium (save schema already fixed in P06)
Parallel: yes, with P10
Chain: no
Deploy: no · Screenshots: ≤4
Read: balance.json meta · docs/spec/game.md#12

# P11-endgame

## Do
- Cấp khó 1–10 after first win, Thử thách ngày from seed YYYYMMDD (fixed squad, biome, waves; personal best), Endless after boss 3, Máy quay đồ with 20 cosmetics (hats, trails, impact effects) shown on the 3D models.

## Done when
- [x] Same date ⇒ identical daily run on two machines (test via seed); cosmetics equip and show in game.

## Log
- Core: `run/{tiers,daily,endless,profile}.ts` (+ `Run.setMode(kind,tier)`, `Run.loop`); profile in its own key `slingbrawl.profile` (Xu, owned, equipped, tierMax, daily bests). Tiers cumulative; all 9 effects wired (rerollsPerWave = rerolls already used when the draft opens; floorHazards = 2 hot-sauce puddles per enemy wave). Daily/Endless runs are not saved; only normal runs resume (RunSave got optional `tier`).
- Small edits outside Touches (needed hooks): combat.ts `walkMul`/`dmgMul`, ai.ts + boss.ts use walkMul, director.ts boss wave also spawns escorts, view.ts `setCosmetics`/`bindCosmetics`, trail colour, balance.json meta (`tierXuPct`, `dailyScore`, gacha `weights`), new `cosmetics.json` (20: 8 hats, 6 trails, 6 impacts) + schema.
- Daily: a Game is bound to one biome, so a daily whose arena differs reloads the page with `?daily=1` (boots on the daily screen, seed = date key, squad/biome from `dailySpec`; retry reseeds the rng). Endless laps the same arena (+25% HP per lap) after the first rest stop; opens when all 3 bosses are beaten.
- Hats are measured from the model bounds, so they fit any species. 3D check: crowns on all 3 heroes at 844x390. Tests: tests/core/endgame.test.ts (16).
- Gotchas: biome walking is still one arena per run (P06 note), so "after boss 3" is read as "all bosses beaten once" for Endless. Not tried on a real phone.
