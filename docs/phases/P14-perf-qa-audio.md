# P14 — Mobile 60fps, QA-3/4/5/7/8, audio overhaul
Status: CLAIMED 2026-12-10T13:25:18Z
Needs: —
Touches: src/view3d/scene.ts, src/view3d/vfx/**, src/view3d/aim.ts, src/view3d/juice.ts, src/view3d/actors/** (segments + blob shadow only), src/view3d/arena/san_thuong/**, src/ui/**, src/platform/**, src/audio/**, public/audio/**, src/locales/vi.json, src/data/balance.json, tests/**
Model: Sonnet 5.5 · medium — every item has concrete numbers in the spec; checkable by grep, tests and Playwright
Chain: ok
Deploy: no · Screenshots: ≤4
Read: docs/spec/v2/DECISIONS.md, docs/spec/v2/03_3D_MODELS_AND_MOBILE_PERF_GUIDE.md §5, docs/spec/v2/00_MANAGER_BRIEF.md §8 (QA-3,4,5,7,8), docs/spec/v2/04_AUDIO.md. Skills: web-ui-multidevice, sound-design.

## Do
1. Graphics presets (DECISIONS 9) in one module, e.g. `src/view3d/quality.ts`, read by scene/actors/vfx: shadows (Thấp/TB: shadowMap off + blob shadow disc per actor at y=0.02 with shared radial texture; Cao: 1024 PCF, not PCFSoft 2048), DPR caps (mobile 1.25, Thấp 1.0, desktop 1.75; also `src/ui/portraits/lineup.ts`), sphere segments (16×12 mobile, 20×16 desktop; one shared geometry cache keyed by size), PMREM only on Cao (Hemisphere + Directional otherwise). Settings screen gets the preset picker (vi.json strings).
2. VFX: particles, aim dots, trails, debris → InstancedMesh pools created once. No `new THREE.Mesh`/`dispose()` in per-frame or per-hit paths (grep proves it).
3. QA-3: WebGL context failure → panel explaining "bật Tăng tốc phần cứng" + "Tải lại" button, never a blank screen.
4. QA-4: bottom-centre `half_tyre` (z +4.2) sits cleanly in the curb gap on Sân Thượng.
5. QA-5: at 1280×720 the team HP bar does not overlap the SLINGBRAWL graffiti (move HUD or graffiti; HUD still never covers court/bumpers).
6. QA-7: at 740×360 the top HUD is one line and keeps "Đã hạ"; the bottom hint hides after the first shot and never wraps over the curb.
7. QA-8: only the active screen is mounted (title screen has no hidden screens' buttons in the DOM). Avoid `backdrop-filter` on dynamic HUD elements.
8. Audio per 04_AUDIO.md: delete the BGM synth, keep toggle + volume, optional `bgm.mp3` loop; tyre "bụp-boing" recipe (170→65 Hz sine + 280→190 Hz layer, 130 ms), warm hit thud with ±6% pitch, soft stretch and pop; remove per-chain rising notes; combo tiers 3/5/8/12/18 from the MP3s, preloaded as AudioBuffers, highest newly reached tier once per shot.

## Done when
- [ ] Unit tests: preset table values; combo-tier picker (2→5 in one shot plays tier 2 only; never twice per shot); bgm loader resolves silently on 404.
- [ ] `grep -rn "new THREE.Mesh" src/view3d/vfx` shows only pool construction; no PCFSoftShadowMap left.
- [ ] Playwright script (add to tools/, text output only): 1280×720 HUD-vs-graffiti boxes don't intersect; 740×360 top HUD single line with "Đã hạ" visible; title screen button count printed and ≤ 20; WebGL-disabled launch (`--disable-gpu --disable-software-rasterizer` or stubbed getContext) shows the help panel.
- [ ] check_devices 7/7, typecheck, tests, build green.

## Log
