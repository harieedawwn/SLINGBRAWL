# Decisions and findings

## Locked by the user (2026-12-10)
1. Style: Soft-Matte Vinyl 3D only. Pixel HD removed (pipeline, shader, toggle).
2. Name: **SLINGBRAWL** everywhere (title, wordmark, graffiti). UI text stays Vietnamese.
3. Less "safe" combat: telegraphed enemy attacks + interrupt crits, wall-slam and domino damage, livelier physics (less drag, heroes keep momentum through enemies), dashed aim preview with one bounce, mid-court bumpers, **one shared team HP bar**.
4. Phones: fullscreen + landscape-only, rotate gate that does not depend on `.is-touch`, same full HUD on PC and phone (no hiding under 420px), HUD never covers the court or corner tyres.
5. Realtime pacing with slow-mo aim (turn-based kept only as a data switch).
6. 6 starters (Capy, Shiba, Axolotl, Mèo Đen, Ếch Xanh, Rái Cá) + 2 unlocks (Bọ Cánh Cứng, Gấu Trúc Đỏ). 24 relics. Coins (Xu) only — no gems, tickets or player level. Web + PWA, no store. 100% offline. 2-player hot-seat and biomes 4–5 after 1.0.

## Playtest of the preview (user + reviewer)
- Loved: vinyl look, Capy model, beanie, faces, squash on hit, rooftop light.
- Problems → fixes now in spec: enemies only walk and stare (→ attack state machine), hero stops dead on enemy hit (→ carry-through 55%, lighter enemies, e 0.75), one hit kills (→ Bình Sơn 60 HP), aim line short (→ 4 + 10·power with one bounce), tyres in dead corners (→ pulled in + hydrant + half-tyres), HUD over tyres on 844×390 (→ fit uses real HUD bands, single pause button), stats hidden on short screens (→ never hide), rotate gate tied to `.is-touch` (→ media query OR coarse pointer), graffiti wall out of frame (→ move into frame, text SLINGBRAWL).

## Technical notes
- Three.js r170 from npm (not CDN). `RoundedBoxGeometry`, `DecalGeometry`, `RoomEnvironment`, `mergeGeometries` from `three/examples/jsm`.
- Face decal: build `DecalGeometry` while the body sits at the origin with identity transforms, then parent it to the same rig node. Body + muzzle are merged (with groups) so one decal covers both.
- `vertexColors: true` materials must only go on geometry that has a colour attribute (the preview's arms rendered black because of this).
- Instanced particles fade with a per-instance alpha attribute (fading colour to black makes dark smoke).
- Headless checks: Playwright Chromium with `--use-angle=swiftshader --enable-unsafe-swiftshader`. In this cloud, the browser lives at `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; `tools/check_devices.mjs` tries it first.

## Balance bot (P12 → P12b, 2026-12-10)
Tool: `npx vitest run --config tools/bot/vitest.config.ts` (env `BOT_RUNS`, `BOT_OUT`). Plays **full runs** through the core: all 3 biomes in order, think, aim in slow-mo, launch; random relic each draft; heal at each rest stop. Times are real seconds incl. 7 s on each draft, 6 s at the rest stop and the 1.3 s clear pause.
- **random**: random direction/power, fires as soon as a charge is up. **greedy**: best target (wind-up > low HP > near), waits for the shot. **human**: greedy + aim error ±8°, 0.6–1.6 s think + 0.5–1.4 s aim, sometimes chains through an ally on the line, avoids the Golem's shielded front.
- Team HP, relics, coins and boosts carry across biomes; enemy HP = `(1 + perBiome·biomeIdx)(1 + perWave·waveIdx)`.

Tier 0, 48 seeds per row, `hpScale { perBiome 0.7, perWave 0.08 }`:

| Bot | Wins | Median min (wins) | Median min (all) | Median s per biome (1/2/3) | Deaths by wave (1–15) | Best chain | Shots |
|---|---|---|---|---|---|---|---|
| random | 40/48 | 7.9 | 7.9 | 135.6 / 167.5 / 137.7 | {"6":1,"7":1,"13":1,"15":1} | 12 | 114.5 |
| greedy | 35/48 | 13.4 | 14.4 | 248.3 / 345.2 / 190.8 | {"7":1,"8":1,"9":1,"14":1,"15":1} | 10.5 | 208 |
| human | 34/48 | **12.0** | **12.0** | 233.9 / 274.1 / 198.3 | {"5":1,"8":1,"9":2,"10":3,"13":1,"14":1,"15":1} | 11 | 123.5 |

Human bot: 71% wins, median full run 12.0 min (edge of the 12–15 target; real players read the cards longer than 7 s, so ~13 in practice). Random bot is faster than any human would be (relics pile up, 6–8 min): it is the floor, not a target.

What I tried (human median / win rate, 48 seeds): perBiome 0.15 → 11.1 min (first walk, 20/24); 0.30+perWave 0.12 → 11.1 / 67%; 0.45 → 11.6 / 69%; 0.55 → 12.0 (35/48 wins); 0.50+perWave 0.05 → 11.0 / 83%; **0.70 → 12.0 / 71%**. Raising HP scale mostly adds deaths at wave 9–10 (biome 2 waves 4–5) rather than minutes, so 0.7 is near the ceiling of what HP alone does.
Gotchas:
- Relics stack over 15 waves (12+ owned): the bot's HP before the last rest stop is ~100% in every win, so biome 3 is the easiest biome of the walk (~3.3 min). Next balance lever is relic power / draft count, not enemy HP.
- `shieldBlocksPct` in enemies.json is not read by combat (shield blocks all or nothing).
