Status: CLAIMED 2026-12-10T00:02:52Z
Needs: P06
Touches: src/core/enemies/boss/**, src/view3d/actors/recipes/aerosol_king*, src/ui/screens/**, src/platform/**, public/**
Model: Sonnet 5.5 · medium
Parallel: no
Chain: no
Deploy: yes (Mốc 2: full first biome) · Screenshots: ≤4
Read: bosses.json · docs/spec/platform.md · docs/spec/copy-vi.md · docs/reference/images/04_* 08_* · skills: art-direction, web-ui-multidevice

# P07-boss1-menus-pwa

## Do
- Vua Bình Xịt: 2 phases (spit puddles + summon; telegraphed roll with stun window), model aerosol_king (big rusty sphere, cone hat, nozzle arms), intro line from data.
- Title screen (SLINGBRAWL wordmark), Sân chung hub as a static 3D rooftop with the squad bouncing + DOM menu (Vào trận, Nhân vật, Máy quay đồ, Thử thách ngày, Thành tích — unfinished ones shown locked), squad select 3 of 6, settings, 6-step contextual tutorial on first run.
- PWA polish: icons, install prompt hint, offline after first load.

## Done when
- [ ] Title → hub → squad → run → boss → result → hub with no dead ends, on 844×390 and desktop.
- [ ] Deployed; Lighthouse PWA installable.

## Log
