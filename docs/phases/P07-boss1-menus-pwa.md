Status: DONE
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
- [x] Title → hub → squad → run → boss → result → hub with no dead ends, on 844×390 and desktop.
- [~] Deployed (push with [deploy]); Lighthouse PWA installable — manifest + SW + icons in place, Lighthouse itself not run here (see Log).

## Log
- Core: `src/core/enemies/boss/boss.ts` (BossBrain + tickBoss). Boss is a `kind:'boss'` body registered through `Combat.registerBoss` with a synthetic EnemyDef, so hp / kill / hit / interrupt / wall-slam / domino reuse the enemy code. Anything that means "a foe" now tests `kind !== 'hero'`.
- Phase 1: spit_puddles (goo zones at/near heroes, ring telegraph per spot) + summon (binh_son, capped by maxEnemiesOnCourt). Phase 2 at ≤50% HP: roll (lane telegraph, mirrors lane at wall bounces, `bounces` then stun `stunAfter`, +`vulnerablePct`% damage while stunned). Hero interrupt on any wind-up still cancels it (stun). Knock-back does not cancel a boss wind-up. Boss death removes its summons. New events: `bossTelegraph`, `bossPhase`; `attack.kind` gained puddles/summon/roll.
- Director: boss wave spawns the one boss (hpMul 1) instead of 8 stand-ins. `bosses.json` got an optional `intro` line per boss (shown as a 2.7 s banner).
- View: `recipes/aerosol_king.ts` (rusty sphere, cone hat, nozzle arms), boss HP bar under the team bar (relayouts the camera when it appears), phase flash.
- UI: Title → Sân chung (squad hops via `View.menu`, menu panel right) → Chọn 3/6 → run → Result (Thử lại / Về Sân chung). Quit from pause goes to the hub. Locked: Máy quay đồ, Thử thách ngày, Thành tích. Settings sheet reachable from title and hub (`SettingsBody` shared with pause). `Game.setSquad()` swaps heroes without reloading. First-run tutorial = 6 contextual hints (`ui/tutorial.ts`), finished for good after the first draft (`sb.tutorial`).
- PWA: vite plugin writes the full dist file list + build hash into `sw.js` (offline after first load), manifest got `id` + `categories`, install button on the title when the browser fires `beforeinstallprompt` (iOS keeps the manual hint in settings).
- Gotchas: old `StartCard` is gone (tests/tools that clicked `#btn-play` still work: it lands on the hub now, then `#btn-start`). `window.__sb.start()` restarts and enters play. Not verified: Lighthouse score and the boss face from the front (it turns toward the nearest hero), real phone touch.
