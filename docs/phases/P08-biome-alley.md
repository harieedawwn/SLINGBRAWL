Status: DONE
Needs: P07
Touches: src/view3d/arena/hem_chao_nong/**, src/view3d/actors/recipes/{sauce_bottle,bun,giant_pan}*, src/core/enemies/boss/chao_gang*, src/core/sim/zones/oil*
Model: Sonnet 5.5 · medium
Parallel: yes, with P09
Chain: no
Deploy: no · Screenshots: ≤4
Read: biomes.json · enemies.json · bosses.json · docs/reference/images/05_*

# P08-biome-alley

## Do
- Hẻm Chảo Nóng dressing (night market lanterns, steamers, brick), oil zones, pan-lid spring bumpers, Chai Tương Ớt + Bánh Bao Hơi models, Chảo Gang boss (fire lanes, spin-pull-blast).

## Done when
- [x] 4 waves + boss playable inside a run (`?biome=hem_chao_nong`); looks like reference 05 (court, lanterns, steamers, pan-lid springs, oil); core edits are registries + 3 tiny hooks.

## Log
- Core: boss attacks now live behind `src/core/enemies/boss/registry.ts` (`BOSS_ATTACKS`: pick/lanes/ring/fire/run/tick). `chao_gang.ts` registers `fire_lanes` (alternating x/z bands on the heroes, hit once per hero per lane, event `bossFire`) and `spin_pull_blast` (1 s positional pull, blast + damage, then stun with `vulnerablePct`). `bossStrike` now only hurts while rolling. `Zone.dps` + `sim/zones/hot_sauce.ts`: Chai Tương Ớt `deathPuddle` -> `hot_sauce` zone, 0.6 s ticks via `damageTeam`. Hooks added in combat.ts: spawn on kill, tick each substep.
- Oil needs no core code: it is a data zone (`frictionMul` 0.4). `speedMul` is still not read anywhere in the sim (pre-existing), so no `zones/oil.ts` was written.
- View: `arena/hem_chao_nong/` (floor plates, brick curbs, lantern strings, stalls, steamers, lit windows), `BUMPER_PROPS` registry in `bumpers.ts` (pan_lid_spring, steamer), recipes sauce_bottle / bun / giant_pan, oil + hot_sauce puddles and fire-lane bands in `vfx/telegraph.ts`, blast vfx.
- `main.ts`: `?biome=<id>` picks the starting biome and the View now follows `game.biomeId` (was always the first biome). Walking one run through all 3 biomes is not done (Run is still single-biome) - belongs with P12/P13 or its own phase.
- Tests: `tests/core/chao_gang.test.ts` (oil, hot sauce, lanes, spin/blast/stun). 106+5 pass. Screenshots 2/4 (wave + boss at 844x390). Not run: check_devices (no HUD changes), real phone.
- Gotcha: velocity nudges below `vStop` (0.25) are zeroed, so the spin pull moves positions directly.
