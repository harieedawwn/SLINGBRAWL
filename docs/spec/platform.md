# Platform, screen and HUD

## Fullscreen & landscape-only (required)
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `theme-color`, `apple-mobile-web-app-capable`, `black-translucent` status bar.
- PWA `manifest.webmanifest`: `"display": "fullscreen"`, `"orientation": "landscape"`, name/short_name `SLINGBRAWL`, icons 192/512 + maskable, `start_url: "./"`. Service worker caches the build for offline play (vite-plugin-pwa or a small hand-written SW).
- First "Chơi" tap (a user gesture) on touch devices: `requestFullscreen({navigationUI:'hide'})` then `screen.orientation.lock('landscape')`, both in try/catch. If the player leaves fullscreen, the pause menu offers "Toàn màn hình" (hidden where the API is missing).
- iOS Safari (no Fullscreen API on iPhone): the pause menu shows one line "Thêm vào màn hình chính để chơi toàn màn hình" when not standalone.
- **Rotate gate:** shown whenever the viewport is portrait and narrow — `matchMedia('(orientation: portrait) and (max-width: 1024px)')` OR (portrait AND coarse pointer). Do not depend on a single `.is-touch` class. While shown: sim paused, aim cancelled, audio ducked. Full-screen overlay with the rotating-phone icon, "Xoay ngang điện thoại để chơi" / "Game chỉ hỗ trợ màn hình ngang."
- Desktop window in portrait at > 1024px wide still renders (camera fit handles it).

## One HUD layout for every screen
Same elements, same places on PC and phone; only `--ui` scale changes. **No media query hides HUD panels.** On short screens (`.is-short`, height < 430) text may switch to a short form from locales (e.g. "Hạ 12" instead of "Đã hạ 12") — never disappear.

```
┌──────────────────────────────────────────────────────────┐
│ [SLINGBRAWL · Đợt 3/5]   [■■■■■■■□□ 240/325]      [⏸]   │  top band
│                          Chuỗi x3! (burst)               │
│                                                          │
│                     C O U R T  (never covered)           │
│                                                          │
│ [🐹][🐶][🐱] ●●○          (hint line)    [x3 · Hạ 12]    │  bottom band
└──────────────────────────────────────────────────────────┘
```
- Top-left: wordmark chip "SLINGBRAWL" + wave. Top-centre: team HP bar (max 40% width). Top-right: one pause button (sound, shake, graphics, fullscreen, exit live in the pause sheet).
- Bottom-left: 3 hero portraits (tap = select; ring shows selected) + charge pips. Bottom-right: best chain + kills. Bottom-centre: one-line hint (tutorial only).
- `--ui = clamp(min(w/1280, h/720), 0.6, 1.25)`; buttons and portraits ≥ 44px; type uses `max(12px, calc(... * var(--ui)))`.
- **Camera fit:** measure the real top-band bottom and bottom-band top (getBoundingClientRect) every resize; fit the inner court **plus all bumpers** inside that free rectangle (binary search on distance at pitch 47°, FOV 30, then `setViewOffset` to centre vertically). Corner tyres must never sit under a HUD element. Check at 844×390, 740×360, 1024×768, 1366×768, 1920×1080, 2560×1080 (21:9).
- Safe areas: HUD padding uses `max(pad, env(safe-area-inset-*))` (boot.js sets `--sat/--sar/--sab/--sal`).
- Height: app uses `var(--vh100)` from boot.js, never `100vh`.

## Performance
- Target 60 fps on a mid Android (e.g. Snapdragon 7-series), ≥ 50 fps on "Thấp".
- Graphics setting: Thấp (pixelRatio 1, shadow 1024, no soft shadows), Trung bình (≤1.5, 2048), Cao (≤2, 2048 PCF soft). Adaptive: drop one notch after 2 s averaging > 21 ms/frame.
- Shadow map updates once per frame (`autoUpdate=false`, `needsUpdate=true` before render). Particles pooled and instanced. No per-frame geometry allocation (the preview's power arc rebuild must become a shader/scale trick).
- WebGL context loss → boot overlay with reload.

## In-app browsers (Zalo, Facebook)
- boot.js stubs `zaloJSV2` and filters foreign errors. Assets get `?v=<build>` cache-busting.
- Storage may be wiped: game must start cleanly with no save.

## Deploy
GitHub Actions builds on push to `main` and deploys to Pages only when the head commit message contains `[deploy]`. Base path `/SLINGBRAWL/` (Vite `base`). The live link is the one the user tests on phones.
