Status: DONE
Needs: P03 P05
Touches: src/core/run/**, src/core/relics/**, src/ui/draft/**, src/ui/hud/**, src/ui/screens/result*, tests/core/run*, tests/core/relics*
Model: Sonnet 5.5 · medium
Parallel: no
Chain: no
Deploy: no · Screenshots: ≤4
Read: docs/spec/game.md#1 · balance.json run · relics.json · docs/spec/copy-vi.md

# P06-run-loop-relics

## Do
- Run structure: biome → waves from biomes.json (staggered entry, max 14 on court), HP scaling formula, wave clear → draft (3 cards by rarity weights, reroll cost 50 +25, skip +20 Xu), boss wave placeholder, Rest Stop after the biome.
- Relic engine: hooks + passive stat mods; implement the 17 relics of groups 1–2. Card UI like reference image 07 (vinyl cards, rarity colours, Vietnamese).
- HUD wave label, coins. Result screen (win/lose stats). Run save/resume in localStorage (versioned).

## Done when
- [x] A full Sân Thượng run (4 waves → boss placeholder → rest stop) is playable start to finish; reload mid-run resumes.
- [x] Tests for every implemented relic and for draft weights/reroll costs.

## Log
- Core: `src/core/relics/` (engine + `effects/` 17 files + registry; passives write `game.mods`, hit adjusters via `hitMod`), `src/core/run/` (`Run` state machine, `WaveDirector`, `draft`, `save`). `Game` got `opts.run`, `mods`, `hitMods`, `shieldBreak`, `applyHeroMods()`; `Combat` applies hit mods, damage-taken mul, stun add.
- Flow: fight -> clear (1.3 s) -> draft (3 cards by biome weights, reroll 50+25, skip +20) -> next wave; wave 5 is a boss-wave PLACEHOLDER (8 biome enemies, hp x1.3, +80 Xu) until P07; then Rest Stop (heal 50% / buy rare 120 Xu / +20% dmg for 1 hero) -> run won. Only one biome is playable: `Run.finishRest()` ends the run; P07/P08 must add the biome switch there (world is built per biome in the Game constructor).
- Save: localStorage key `slingbrawl.run`, `version: 1`, written at wave start, draft and rest; mid-wave reload restarts that wave with the HP it began with. Cleared on win/lose/quit/new run. Game rng is re-seeded on restore from seed + wave + drafts.
- UI: `src/ui/draft/` (DraftScreen, RestScreen, cards, `draft.css`), `src/ui/screens/result.tsx`; HUD shows coins + card count (bottom right) and "Đợt Trùm". Start card offers "Tiếp tục lượt chơi" / "Lượt chơi mới" when a save exists.
- Checked: 844x390 and 740x360 shots of draft, reroll, rest, hero pick, result, reload-resume (scripted kills, no page errors); check_devices 7/7 PASS.
- Gotchas: relic VFX not added (damage numbers only; P12 polish); giant_marble scales body `r` (view reads it from snapshot); `spare_potion`/shield have no float text yet; group-3 relics (P10) just need a JSON entry + effect file + registry line, they are skipped from drafts until then.
