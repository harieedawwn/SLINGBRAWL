Status: CLAIMED 2026-12-10T03:10:08Z
Needs: P12
Touches: src/core/run/**, src/core/sim/game.ts, src/core/sim/world.ts, src/view3d/view.ts, src/view3d/arena/**, src/main.ts, src/ui/screens/result*, src/data/balance.json, tests/core/run*, tools/bot/**
Model: Sonnet 5.5 · high — core run flow + save migration + arena swap; spec is clear, edge cases are many
Parallel: no
Chain: no
Deploy: no · Screenshots: ≤3
Read: docs/spec/game.md §1 §12; src/core/run/run.ts; docs/spec/notes.md (Balance bot); docs/phases/P08 + P11 logs

# P12b-biome-walk

Spec says a run is 3 biomes × 5 waves (Rest Stop after each boss, win after boss 3). The code still wins at the first Rest Stop and a Game is bound to one arena (found in P08/P11/P12).

## Do
- Run walks `balance.run.biomes` in order: after the rest stop of biome 1 and 2, load the next biome (walls, bumpers, floor zones, friction) into the same Game, keep team HP, relics, coins, boosts; `biomeIdx` drives `hpScale.perBiome`.
- View swaps the arena (and the menu/daily paths keep working; daily still picks its own start biome).
- Save: `biomeIdx` in RunSave with a migration (old saves = biome index of their `biome`).
- Endless starts after boss 3 of a full run (not after one lap of one arena).
- Bot: play full 3-biome runs and re-check the 12–15 min median; retune data if it drifts.

## Done when
- [ ] A normal run goes Sân Thượng → Hẻm Chảo Nóng → Quảng Trường Băng and is won after boss 3 (test).
- [ ] Old saves load; resume mid-biome-2 works (test).
- [ ] Bot median full run 12–15 min at tier 0, numbers in docs/spec/notes.md.

## Log
