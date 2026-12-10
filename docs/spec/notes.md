# Decisions and findings

## Locked by the user (2026-12-10)
1. Style: Soft-Matte Vinyl 3D only. Pixel HD removed (pipeline, shader, toggle).
2. Name: **SLINGBRAWL** everywhere (title, wordmark, graffiti). UI text stays Vietnamese.
3. Less "safe" combat: telegraphed enemy attacks + interrupt crits, wall-slam and domino damage, livelier physics (less drag, heroes keep momentum through enemies), dashed aim preview with one bounce, mid-court bumpers, **one shared team HP bar**.
4. Phones: fullscreen + landscape-only, rotate gate that does not depend on `.is-touch`, same full HUD on PC and phone (no hiding under 420px), HUD never covers the court or corner tyres.
5. Realtime pacing with slow-mo aim (turn-based kept only as a data switch).
6. 6 starters (Capy, Bánh Quy, Hồng Đào, Mực, Cốm, Tia) + 2 unlocks (Bọ Đồng, Gấu Đỏ). 24 relics. Coins (Xu) only — no gems, tickets or player level. Web + PWA, no store. 100% offline. 2-player hot-seat and biomes 4–5 after 1.0.

## Playtest of the preview (user + reviewer)
- Loved: vinyl look, Capy model, beanie, faces, squash on hit, rooftop light.
- Problems → fixes now in spec: enemies only walk and stare (→ attack state machine), hero stops dead on enemy hit (→ carry-through 55%, lighter enemies, e 0.75), one hit kills (→ Bình Sơn 60 HP), aim line short (→ 4 + 10·power with one bounce), tyres in dead corners (→ pulled in + hydrant + half-tyres), HUD over tyres on 844×390 (→ fit uses real HUD bands, single pause button), stats hidden on short screens (→ never hide), rotate gate tied to `.is-touch` (→ media query OR coarse pointer), graffiti wall out of frame (→ move into frame, text SLINGBRAWL).

## Technical notes
- Three.js r170 from npm (not CDN). `RoundedBoxGeometry`, `DecalGeometry`, `RoomEnvironment`, `mergeGeometries` from `three/examples/jsm`.
- Face decal: build `DecalGeometry` while the body sits at the origin with identity transforms, then parent it to the same rig node. Body + muzzle are merged (with groups) so one decal covers both.
- `vertexColors: true` materials must only go on geometry that has a colour attribute (the preview's arms rendered black because of this).
- Instanced particles fade with a per-instance alpha attribute (fading colour to black makes dark smoke).
- Headless checks: Playwright Chromium with `--use-angle=swiftshader --enable-unsafe-swiftshader`. In this cloud, the browser lives at `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; `tools/check_devices.mjs` tries it first.

## Balance bot (P12, 2026-12-10)
Tool: `npx vitest run --config tools/bot/vitest.config.ts` (env `BOT_RUNS`, `BOT_OUT`). Plays each biome in real time through the core: think, aim in slow-mo, launch; random relic each draft; heal at the rest stop. Times are real seconds incl. 7 s on each draft and the 1.3 s clear pause.
- **random**: random direction/power, fires as soon as a charge is up. **greedy**: best target (wind-up > low HP > near), waits for the shot. **human**: greedy + aim error ±8°, 0.6–1.6 s think + 0.5–1.4 s aim, sometimes chains through an ally on the line, avoids the Golem's shielded front.
- A run is still one biome in code (see Run.finishRest); the 3-biome figure sums the biome medians. Real 3-biome runs add +15%/+30% enemy HP in biomes 2/3, so expect ~+1 min.

Tier 0, 32 seeds per row, after tuning:

| Biome | Bot | Wins | Median min | Median wave s (1–5) | Deaths by wave | HP left (wins) | Best chain | Shots |
|---|---|---|---|---|---|---|---|---|
| san_thuong | random | 32/32 | 2.3 | 24.4 / 23.3 / 25.7 / 29.8 / 19.0 | {} | 90% | 8 | 35 |
| san_thuong | greedy | 32/32 | 4.2 | 21.2 / 26.1 / 92.6 / 46.4 / 29.1 | {} | 71% | 7.5 | 67 |
| san_thuong | human | 30/32 | 4.0 | 28.8 / 27.5 / 50.9 / 55.0 / 48.7 | {"5":1} | 56% | 7 | 47 |
| hem_chao_nong | random | 30/32 | 3.1 | 27.3 / 23.4 / 46.6 / 31.6 / 28.6 | {"5":2} | 59% | 7 | 55 |
| hem_chao_nong | greedy | 20/32 | 6.9 | 26.2 / 22.1 / 154.0 / 44.3 / 39.8 | {"3":1,"4":8,"5":2} | 41% | 6 | 117 |
| hem_chao_nong | human | 23/32 | 4.1 | 31.7 / 25.0 / 77.5 / 62.4 / 56.0 | {"4":5,"5":4} | 38% | 6 | 47 |
| quang_truong_bang | random | 29/32 | 4.4 | 30.9 / 62.1 / 38.7 / 39.4 / 60.5 | {"5":1} | 52% | 7 | 76 |
| quang_truong_bang | greedy | 25/32 | 5.6 | 27.3 / 93.6 / 47.0 / 56.4 / 55.3 | {"3":2,"4":1,"5":2} | 40% | 7 | 74.5 |
| quang_truong_bang | human | 23/32 | 4.9 | 35.9 / 82.4 / 42.8 / 51.1 / 86.8 | {"3":4,"4":3,"5":1} | 30% | 6 | 54.5 |

3-biome run (human bot, sum of biome medians): **13.1 min**

Changes from the first pass (3-biome 13.9 min, human wins 9/12, 3/12, 5/12; Golem waves up to 3–5 min):
- Golem shield arc 120° → 90° (lone Golem walking into the squad stalled waves for minutes).
- Waves: Sân Thượng w1 Bình Sơn 4→5, w2 +1 Pháo Chạy, w3 Bình Sơn 3→4; Hẻm w1 Bình Sơn 3→4, w4 Chai Tương Ớt 3→2 +1 Bình Sơn; Quảng Trường w1 Bình Sơn 5→6, w4 Golem 2→1 +1 Bình Sơn.
- Bosses: Vua Bình Xịt HP 600→800 (died in ~25 s); Chảo Gang lanes 12→10, blast 15→12; Người Tuyết ice blocks 12→10.
- Note: `shieldBlocksPct` in enemies.json is not read by combat (shield blocks all or nothing).
