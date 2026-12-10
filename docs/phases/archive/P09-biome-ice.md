Status: DONE
Needs: P07
Touches: src/view3d/arena/quang_truong_bang/**, src/view3d/actors/recipes/concrete_snowman*, src/core/enemies/boss/nguoi_tuyet*, src/core/sim/zones/ice*
Model: Sonnet 5.5 · medium
Parallel: yes, with P08
Chain: no
Deploy: no · Screenshots: ≤4
Read: biomes.json · bosses.json · docs/reference/images/06_*

# P09-biome-ice

## Do
- Quảng Trường Băng dressing (snow, icicles, frozen fountain), low friction, frozen enemies slide like billiard balls and damage others, Người Tuyết Bê Tông (ice blocks you can bounce back into him, ice armor broken by chain ≥ 2 or a block).

## Done when
- [x] 4 waves + boss playable; looks like reference 06; frozen-slide domino works.

## Log
- Core: `sim/zones/ice.ts` (`frozenSlideBonus`): in a biome with `rules.frozenEnemiesSlide`, a frozen enemy that domino-hits another deals `frozenSlideDmg` (20) extra to what it hits. Low friction is just `friction 0.55` in data (already scales drag). Boss attacks in `enemies/boss/nguoi_tuyet.ts`: `throw_ice_blocks` (projectiles flagged `ice`; a hero moving >= 3 bats one back and it hits only its thrower for `reflectDmgToBoss`, src `ice_block`) and `ice_armor` (absorbs `absorbPct` 85 for `duration` 10 s; a chain >= 2 or a returned block breaks it -> boss stunned + vulnerable). New registry hook `BossAttackImpl.absorb` (called from `Combat.hurt`), event `bossArmor`, `ProjectileSnap.ice`.
- Data: added `blockRadius`, `absorbPct`, `duration`, `vulnerablePct`, `vulnerable` to the two attacks in bosses.json (passthrough keys).
- View: `arena/quang_truong_bang/` (glossy cracked floor, snow-banked curbs, icicle shopfronts, pines, lamps) + `props.ts` (frozen_fountain, snow_tyre), recipe `concrete_snowman` (ice shell in `root.userData.armor`, toggled by `bossArmor`), ice blocks drawn pale blue, telegraph rings for both attacks.
- Tests: `tests/core/nguoi_tuyet.test.ts` (5). 111 pass. Screenshots 2/4 (844x390 wave + boss). Not run: check_devices (no HUD changes), real phone.
- Gotcha: the fountain at (0,0) blocks straight shots along z=0, so boss blocks only reach heroes off the centre line. Snowman is near-white; "concrete" look is the hat/lumps only (taste, P12).
