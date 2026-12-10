Status: DONE
Needs: P08 P09
Touches: src/core/relics/effects/** (group 3), src/core/run/meta*, src/ui/screens/{collection,trophies}*
Model: Sonnet 5.5 · medium
Parallel: yes, with P11
Chain: no
Deploy: no · Screenshots: ≤4
Read: relics.json group 3 · heroes.json unlock · docs/spec/game.md#12

# P10-relics3-unlocks

## Do
- 7 group-3 relics (tether, home_to_ally, oil_trail, ghost_twin, wall_warp, gravity_well, revive).
- Unlocks for Bọ Đồng and Gấu Đỏ, 15 achievements, Sổ tay (heroes, enemies, relics seen).

## Done when
- [x] All 24 relics drawable and tested; unlocks persist; Sổ tay fills as you play.

## Log
- 7 effect files in `src/core/relics/effects/` (tether, home_to_ally, oil_trail, ghost_twin, wall_warp, gravity_well, revive) + registry lines; new `tick` event (240 Hz) for timers; `Game.spawnGhost`, `Game.reviveUsed` (reset by `reset()`).
- `src/core/run/meta.ts`: versioned `slingbrawl.meta` save (unlocked heroes, achievements, seen heroes/enemies/relics, counters). Bọ Đồng = kill boss `nguoi_tuyet_be_tong`; Gấu Đỏ = chain ≥ 5.
- `src/data/achievements.json` (15) + zod schema + crossCheck; UI: Sổ tay (3 tabs) and Thành tích screens, locked heroes shown on squad screen with lock text, toast on unlock.
- Tests: tests/core/relics3.test.ts, meta.test.ts. Checked 844×390 and 740×360 by hand (no overflow); `tools/check_devices.mjs` hung on this box, not run to the end.
- Gotchas: ghost_twin copies a hero body (same defId) into the shot, removed after `duration` or at shot end; its view model is the striker's. View has no dedicated VFX for `tether`/`oil_trail`/`ghost_twin`/`wall_warp`/`gravity_well`/`revive` skill events yet (P12 polish); oil puddles use zone kind `oil_trail` (slick, draws as default zone).
