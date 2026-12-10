Status: DONE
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
- [x] A normal run goes Sân Thượng → Hẻm Chảo Nóng → Quảng Trường Băng and is won after boss 3 (test).
- [x] Old saves load; resume mid-biome-2 works (test).
- [x] Bot median full run 12–15 min at tier 0, numbers in docs/spec/notes.md.

## Log
- 2026-12-10 · DONE. A run now walks `balance.run.biomes`: `Game.loadBiome(id)` swaps walls, bumpers, floor zones and friction in the same Game (enemies/shots cleared, heroes back to start spots, team HP/relics/coins/boosts kept). `Run.finishRest` moves on to the next biome (`enterBiome`), wins after the last; Endless laps back to biome 0 (`loop++`) after biome 3; Daily still plays its one biome and is won at its rest stop. `Run.setMode(kind, tier, entry)` sets the starting biome (daily biome, or `?biome=`/first).
- HUD/result now count the whole pass: `Run.waveTotal` = 15 (Daily 5), `wavesDone`, `waveNo` includes laps. Endless score uses `loop·3 + biomeIdx`.
- Save v2: `biomeIdx` added; v1 saves still load (index derived from their `biome`); `restore()` loads the saved biome into the Game.
- View: `View.setBiome(id)` (called from the frame loop in main.ts when `game.biomeId` changes) removes + disposes the old arena group, builds the new one, rebuilds the sky (`skyTexture` split out of `createStage`), clears decals, re-fits the camera and refreshes the static shadow map (`autoUpdate` is off, so `needsUpdate` is required).
- Balance: `hpScale.perBiome` 0.15 → 0.7 (perWave stays 0.08). Bot now plays full 3-biome runs; human 12.0 min median, 71% wins; table + what I tried in docs/spec/notes.md.
- Tests: tests/core/run.test.ts (walk to the win, carry-over, biome scaling, resume mid-biome-2, v1 save, daily, restart), endgame endless test rewritten for the walk. 146 tests pass; browser run through all 3 biomes without console errors.
- Touched slightly outside the list, needed for the swap: `src/view3d/scene.ts` (skyTexture), `tests/core/endgame.test.ts`.
- Gotchas: relics stack (12+ owned) so HP before the last rest stop is ~100% in every bot win and biome 3 is the easiest; next lever is relic power, not enemy HP. Human median sits at the low edge of 12–15 (bot reads cards 7 s; real players slower).
