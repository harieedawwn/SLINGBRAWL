Status: CLAIMED 2026-12-09T23:46:32Z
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
- [ ] A full Sân Thượng run (4 waves → boss placeholder → rest stop) is playable start to finish; reload mid-run resumes.
- [ ] Tests for every implemented relic and for draft weights/reroll costs.

## Log
