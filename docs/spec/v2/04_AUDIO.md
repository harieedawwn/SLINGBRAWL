# Hướng Dẫn Âm Thanh (Audio Overhaul v2.0)

## 1. Nhạc Nền (BGM) — Bỏ Nhạc Synth, Giữ Sẵn Nút & Khe Cắm File
- **Xoá / tắt hoàn toàn** bộ phát nhạc nền synth tự sinh (procedural BGM) hiện tại vì nghe không hay.
- **GIỮ NGUYÊN** nút bật/tắt nhạc nền (BGM toggle) trong HUD/Cài đặt và cơ chế quản lý âm lượng BGM.
- Cắm sẵn trình tải file nhạc nền tĩnh trỏ tới `public/audio/bgm.mp3` (hoặc cấu hình trong `audioManager`):
  - Nếu `bgm.mp3` tồn tại: phát lặp mượt (`loop: true`), tôn trọng nút bật/tắt BGM của người chơi.
  - Nếu chưa có file (`404` / lỗi decode): im lặng hoàn toàn, **không hiện lỗi console đỏ hay crash**, để chủ dự án chỉ cần thả file nhạc vào `public/audio/bgm.mp3` sau này là chạy ngay.

---

## 2. Hiệu Ứng Va Chạm (SFX) — Bỏ Kiểu AI Slop, Giữ Chất Foley Bánh Xe
- Thay toàn bộ tiếng va chạm bíp/synth chói tai kiểu AI bằng **Foley trầm-ấm (low-mid)** lấy cảm hứng từ bản demo HTML:
  - **Va chạm lốp xe (Tyre Bounce)**: Âm trầm đàn hồi *bụp-boing* (sine pitch-drop nhanh `170Hz → 65Hz` + lớp bật cao su mềm `280Hz → 190Hz`, tắt gọn trong `130ms`). Đây là tiếng đặc trưng nhất của game — phải nghe sướng tai.
  - **Va chạm quái / đồng đội**: Tiếng va gỗ/nhựa đặc ấm (bandpass noise ngắn `25ms` + thud `120–160Hz`), có thay đổi pitch nhẹ ngẫu nhiên `±6%` để không bị lặp máy móc.
  - **Kéo dây thun**: Tiếng căng dây nhẹ trầm, không rít.
  - **Quái chết / Boss nổ**: Pop trầm gọn gàng, không chói gắt.

---

## 3. Âm Thanh Mốc Combo — Không Phát Giai Điệu Mỗi +1 Combo!
- **QUAN TRỌNG**: Khi đang đánh chuỗi combo (`x1, x2, x4, x6, x7...`), **KHÔNG phát bất kỳ nốt nhạc đi lên nào** — chỉ phát tiếng va chạm bình thường của game.
- **CHỈ phát âm thanh combo khi chạm đúng 5 mốc cố định** bằng 5 file MP3 đã cắt gọn, nâng cao độ nhẹ (không tăng tốc/speedup) có sẵn trong thư mục `audio/` này:

| Mốc Combo | File âm thanh | Thời lượng | Ghi chú |
|---|---|---|---|
| **Combo ×3** | `combo_tier_1.mp3` | `0.46s` | Mốc mở đầu gọn gàng |
| **Combo ×5** | `combo_tier_2.mp3` | `0.41s` | Cao độ nhỉnh hơn |
| **Combo ×8** | `combo_tier_3.mp3` | `0.41s` | Bắt đầu nóng máy |
| **Combo ×12** | `combo_tier_4.mp3` | `0.65s` | Ngân vang rõ hơn |
| **Combo ×18+** | `combo_tier_5.mp3` | `1.13s` | Dài nhất & cao nhất — cảm giác đỉnh cao |

- Copy cả 5 file vào `public/audio/sfx/` và preload 1 lần qua Web Audio API (`AudioBuffer`) để phát không bị trễ trên mobile.
- Mỗi mốc chỉ kích hoạt **1 lần duy nhất trong mỗi phát bắn** (ví dụ nếu 1 phát bắn nhảy từ x2 lên x5 thì phát `combo_tier_2.mp3`, không phát đè cùng lúc 2 file).
