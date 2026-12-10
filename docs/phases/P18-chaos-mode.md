# P18 — Hỗn Loạn mode, 6 Tiến Hoá Cộng Hưởng, remove daily
Status: DONE
Needs: P17
Touches: src/core/run/**, src/core/relics/evolutions/** (new), src/data/balance.json, src/data/biomes.json, src/data/relics.json (evolution entries), src/data/achievements.json, src/data/schema.ts, src/ui/screens/** (menu, result, delete daily.tsx), src/ui/store.ts, src/ui/app.tsx, src/main.ts (mode wiring only), src/locales/vi.json, docs/spec/game.md, tests/**
Model: Sonnet 5.5 · medium — mode rules are numeric; evolutions are hook combinations
Chain: ok
Deploy: no · Screenshots: ≤2
Read: docs/spec/v2/DECISIONS.md (5,7), docs/spec/v2/02_CHAOS_MODE_AND_COMBAT_SPEC.md §1, docs/spec/v2/01_NAMING_AND_COPY_V2.md §4 §6.

## Do
1. Remove daily everywhere (DECISIONS 7), save migration v2→v3, menu shows Chơi Thường + Hỗn Loạn (+ existing endless/tiers if they stay reachable today).
2. Hỗn Loạn rules from §1: stack cap 99, enemy count ×1.5/1.8/2.0 by biome spawned in 2 pulses, 15% elites (+20% size, gold rim flag for the view, +60% HP, ×2 coins, drop +1 shot), draft 4 cards + 1 free reroll, shop −15%, +2 shots per wave (P15 chaos budget).
3. Evolutions: 6 entries per §6, offered with high weight in the next draft once the pair is owned, Epic/evolution card frame. Each = one file in `src/core/relics/evolutions/` + registry line.
4. Meta/achievements: replace daily achievements with Hỗn Loạn ones (plain names).

## Done when
- [x] `grep -rni daily src` returns nothing except the save migration.
- [x] Core tests: chaos spawn counts per biome; elite roll rate over a seeded 1000-spawn sample 15% ±3; draft size 4 + free reroll; shop price −15%; each evolution unlocks from its pair and its effect fires.
- [x] v2 save (with daily data) migrates to v3 and loads.
- [x] balance_bot completes one chaos run on a fixed seed.
- [x] typecheck, tests, build green.

## Log
- Daily removed (core/ui/locale/profile/achievements); profile v3 + run save v3 accept v1/v2 and drop per-day data. `Run.chaos` is now derived from `kind==='chaos'` (`setMode('chaos')`).
- Chaos: `balance.chaos` block; `WaveDirector.start(spec, hp, chaosMul)` splits into 2 pulses (2nd when alive <= 30% of pulse 1), elite roll via `rollElite`; `Body.elite`, kill event `elite`, `Game.grantShot`.
- Evolutions: 6 `relics.json` entries with `evolution.needs`, effects in `src/core/relics/evolutions/` merged into `RELIC_EFFECTS`; excluded from normal draft pool, inserted at slot 0 with 85% odds in chaos; held once. Card frame `.rcard--evo`, 6 new icons.
- Hub: "Chơi Thường" + "Hỗn Loạn" buttons (chaos starts directly with current squad). 5 chaos achievements; relics_all n 24 -> 36.
- Tests: tests/core/chaos.test.ts (23); balance bot `BOT_MODE=chaos` finishes a chaos run. Not checked: Playwright screenshots (no visual change beyond hub button + evo frame), real devices.
- Gotcha: elite coin/shot handled in Run kill listener; elite visuals (gold rim, size) are only data (`Body.elite`, bigger `r`) — view rim still TODO for P19.
