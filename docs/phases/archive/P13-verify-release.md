Status: DONE
Needs: P12 P12b
Touches: any (bug fixes only)
Model: Sonnet 5.5 · high — verify pass against the spec, cheaper than building at high
Parallel: no
Chain: no
Deploy: yes (1.0) · Screenshots: ≤4
Read: docs/spec/*.md · docs/INBOX.md

# P13-verify-release

## Do
- Run all tests, device checker on every profile, 21:9 and 4:3, Zalo/Facebook in-app, offline PWA, low graphics fps check, save migration from older versions, copy review against copy-vi.md.
- Fix what fails; list anything not verifiable on real devices.

## Done when
- [x] All green, no console errors, release notes in the phase log, deployed 1.0.

## Log

### 2026-12-10 — verify pass, release 1.0
- `typecheck`, 146 unit/data tests, `npm run build`: green. `check_devices.mjs` 7/7 profiles PASS (gồm Zalo iPhone, tablet dọc/ngang).
- Playwright chơi thật (vào trận, kéo bắn 4 lần) ở 844×390, 740×360, 1024×768 (4:3), 1366×768, 2560×1080 (21:9): không lỗi console/pageerror, HUD không tràn khỏi màn, sân + bumper nằm gọn giữa hai dải HUD. 390×844 dọc: hiện cổng xoay ngang.
- **Bug sửa:** offline PWA không chạy — `caches.match` trượt vì máy chủ trả `Vary: Origin` còn script `crossorigin` gửi `Origin`. `public/sw.js` giờ dùng `ignoreVary: true` cho cả điều hướng lẫn asset. Đã thử lại: tắt mạng + reload vẫn vào được game.
- Save: bỏ localStorage / save+meta+profile hỏng → khởi động sạch ở màn chính; save v1 → v2 có test (`run.test.ts`).
- Copy: `vi.json` + data không có cụm "AI slop" trong copy-vi.md; code không hard-code chữ Việt (chỉ thông báo lỗi validate cho dev trong schema.ts).
- Version 1.0.0.
- **Chưa kiểm được (cần máy thật):** fps thực trên Android tầm trung (headless chỉ có GL phần mềm, ~9 fps không đại diện), cảm giác kéo-bắn bằng cảm ứng, fullscreen + khoá xoay, cài PWA, âm thanh/nhạc, Zalo/Facebook thật.
- Release notes 1.0: 3 biome (Sân Thượng, Chợ Đêm, Sân Băng), mỗi lượt chạy đi qua cả 3 biome, 3 trùm, 8 nhân vật (6 có sẵn, 2 mở khoá), relic, gacha, daily, tiers, endless, PWA offline.
