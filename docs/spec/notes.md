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
