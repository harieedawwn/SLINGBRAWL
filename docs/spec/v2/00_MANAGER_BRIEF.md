# SLINGBRAWL v2.0 — Manager Brief (Từ Chủ Dự Án + QA)

Tài liệu tổng hợp toàn bộ mục tiêu nâng cấp từ **v1.0.0 (`3ae0aec`)** lên **v2.0.0**.
Manager tự đánh giá codebase hiện tại, cài bộ `.claude/` nếu thấy cần, rồi tự chia phase và thực thi. **Không cần playtest** (chủ dự án và Gemini sẽ test trực tiếp trên máy thật + trình duyệt).

---

## 1. Bỏ Thử Thách Ngày → Thay Bằng Chế Độ "Hỗn Loạn" (Overdrive Stack)
- **Xoá hoàn toàn** chế độ "Thử thách ngày" (Daily Challenge) khỏi menu và logic.
- **Thêm duy nhất 1 chế độ mới: `Hỗn Loạn`** (chi tiết đầy đủ ở `02_CHAOS_MODE_AND_COMBAT_SPEC.md`):
  - Thẻ nâng cấp (Relic) **cộng dồn vô hạn** (stackable, ví dụ lấy 3–4 lá Sét hoặc 3 lá Lò Xo).
  - Thêm **6 Tiến Hoá Cộng Hưởng (Synergy Evolutions)** khi ghép đúng cặp thẻ nâng cấp.
  - Đàn quái đông gấp **1.5× – 2×**, bù lại cho thêm lượt bắn hào phóng + chọn thẻ 4 lá/lần + Shop giá mềm hơn để người chơi build đội hình "phá màn" cực đã tay.

## 2. Cơ Chế Lượt Bắn Có Giới Hạn + Đánh Đổi Máu (Hướng A — Cân Bằng Hào Phóng)
- **Bỏ cơ chế tự hồi lượt vô hạn theo thời gian**. Mỗi đợt (wave) có **Ngân Sách Lượt Bắn (Shot Budget)** rõ ràng nhưng **hào phóng** để người chơi giỏi thấy mình làm chủ:
  - Đợt thường: **9 – 11 lượt bắn** (tuỳ biome/đợt).
  - Đợt Boss: **18 – 22 lượt bắn**.
- **Hoàn lượt (+1 lượt)** ngay khi làm được 1 trong 3 điều:
  1. Chuỗi va chạm **Chain ×3+** trong 1 cú bắn.
  2. **Ngắt chiêu (Interrupt)** quái hoặc Boss đang tụ lực.
  3. **Hạ ≥ 2 quái** trong cùng 1 cú bắn.
- **Thưởng Par (dư lượt cuối đợt)**: `+15 Xu` (đợt thường) / `+20 Xu` (đợt Boss) cho mỗi lượt còn dư.
- **Đánh Đổi Máu (Blood Overdraft)**: Khi hết lượt (`0/N`), người chơi **vẫn bắn tiếp được** bằng cách trích máu thật của đội (**12% → 16% → 20%** Max HP mỗi phát quá hạn, xuyên giáp/khiên). Nút/viền kéo chuyển đỏ cảnh báo rõ số máu sẽ mất.

## 3. Tăng Máu Quái & Boss + Hiện Thanh Máu Quái Thường
- Quái thường tăng **×1.6 – 1.8 HP** và **bắt buộc có thanh máu mini gọn gàng trên đầu** (chỉ hiện khi < 100% HP hoặc khi bị nhắm).
- Boss tăng **×3.0 – 3.5 HP** để trận đánh Boss thực sự kịch tính:
  - `Vua Bình Xịt`: ~**1,900 HP**
  - `Vua Chảo`: ~**2,600 HP**
  - `Quái Vật Lông Tuyết`: ~**3,400 HP**
- Chi tiết thông số ở `02_CHAOS_MODE_AND_COMBAT_SPEC.md`.

## 4. Làm Rõ Bản Sắc 6 Nhân Vật Khởi Đầu (Khác Biệt Rõ, Không OP)
- Hiện tại các nhân vật khác nhau quá ít (chỉ hơn kém nhẹ độ nảy/tốc độ).
- Thiết kế lại bộ kỹ năng Bắn (Launch) & Đụng Đồng Đội (Bump) sao cho mỗi con mang 1 lối chơi riêng biệt nhưng có đánh đổi rõ ràng (chi tiết ở `02_CHAOS_MODE_AND_COMBAT_SPEC.md`).

## 5. Đặt Tên Lại Toàn Bộ Game (Chống AI Slop)
- Đổi toàn bộ tên gượng ép, sến sẩm sang tiếng Việt tự nhiên, đời thường (bảng đối chiếu 1-1 ở `01_NAMING_AND_COPY_V2.md`).
- **Nhân vật**: `Capy`, `Shiba` (bỏ *Bánh Quy*), `Axolotl` (bỏ *Hồng Đào*), `Mèo Đen` (bỏ *Mực*), `Ếch Xanh` (bỏ *Cốm*), `Rái Cá` (bỏ *Tia*), `Bọ Cánh Cứng` (bỏ *Bọ Đồng*), `Gấu Trúc Đỏ` (bỏ *Gấu Đỏ*).
- **Màn chơi**: `Sân Thượng` (giữ), `Chợ Đêm` (bỏ *Hẻm Chảo Nóng*), `Sân Băng` (bỏ *Quảng Trường Băng*).
- **Quái & Boss**: `Bánh Bao` (bỏ *Bánh Bao Hơi*), `Vua Bình Xịt`, `Vua Chảo` (bỏ *Chảo Gang Khổng Lồ*), `Quái Vật Lông Tuyết` (bỏ *Người Tuyết Bê Tông*).
- **Thẻ & Hiệu ứng**: Tên mộc mạc (`Sét`, `Băng`, `Lửa`, `Khiên`, `Lò Xo`, `Nam Châm`, `Bình Máu`) — tuyệt đối không đặt kiểu *"Sét tím"*; chỉ đặt tên ngầu (`Lôi Thần`, `Lôi Điểu`, `Huyết Chiến`, `Bão Tuyết`, `Phân Thân`, `Hố Đen`) cho tầng Tiến Hoá / Cực Phẩm. Mở rộng từ **24 → 36 thẻ**.

## 6. Nâng Cấp 3D Model, Biểu Cảm, Material & Thẻ Bài
- Xem toàn bộ 6 ảnh mẫu trong `images/` và hướng dẫn kỹ thuật ở `03_3D_MODELS_AND_MOBILE_PERF_GUIDE.md`.
- **TUYỆT ĐỐI KHÔNG dán ảnh PNG vào mesh 3D**. Dựng hình bằng Three.js procedural geometry + procedural `CanvasTexture` / `bumpMap` / `roughnessMap` để bề mặt có chất liệu (lông mịn, len đan, kim loại phay, sứ bóng) chứ không phải quả cầu trơn low-effort.
- **Sửa lỗi tai xuyên mũ**: Mũ bảo hiểm của `Shiba` phải có **2 khe khoét tai** rõ ràng; mũ len của `Capy` đội gọn phía trên đỉnh đầu, không cắt xuyên tai.
- **Biểu cảm Canvas 2D (6 trạng thái)**: Khi người chơi **kéo dây nhắm bắn**, mặt nhân vật phải **cười hớn hở / hào hứng (`^▽^`)** thay vì đơ cứng.
- **UI Thẻ Relic**: Thiết kế lại 3 khung Common / Rare / Epic có chiều sâu và chất liệu nhám tinh tế theo `images/06_relic_cards_ui_tiers.jpg`.

## 7. Âm Thanh (Audio Overhaul)
- Xem chi tiết ở `audio/README_AUDIO.md`.
- **Tắt/xoá hoàn toàn nhạc nền synth (BGM procedural)**, nhưng **GIỮ NGUYÊN nút bật/tắt nhạc nền + cơ chế load file nhạc** (trỏ sẵn tới `public/audio/bgm.mp3` — nếu file tồn tại thì phát lặp, không tồn tại thì im lặng không báo lỗi) để chủ dự án tự thả nhạc vào sau.
- **Thay SFX nghe kiểu AI slop**: Giữ/làm lại tiếng va chạm nảy bánh xe ấm, nảy, đầm tay (low-mid Foley).
- **Bỏ kiểu phát giai điệu đi lên theo từng +1 combo**: Khi đang combo, chỉ phát tiếng va chạm bình thường. **Chỉ phát âm thanh combo khi chạm đúng 5 mốc cố định (`x3`, `x5`, `x8`, `x12`, `x18`)** bằng 5 file MP3 đã cắt & nâng cao độ sẵn trong `audio/combo_tier_1.mp3` → `combo_tier_5.mp3` (clip thứ 5 dài nhất & cao nhất).

## 8. Tối Ưu 60fps Mobile + Sửa 8 Lỗi QA Bản v1.0.0
1. **Hiệu năng Mobile (ưu tiên cao — hiện rất lag trên điện thoại)**:
   - Bỏ shadow map `2048×2048` mỗi khung hình trên mobile; chuyển sang **blob shadow** (đĩa tối dưới chân) hoặc shadow map `512×512` ở mức Cao.
   - Giảm segment quả cầu nhân vật/quái từ `28×22` xuống `16×12` (mobile) / `20×16` (desktop).
   - Gom hạt nổ, tia ngắm, mảnh vỡ sang `InstancedMesh` (không tạo/huỷ `Mesh` liên tục trong combat).
   - Khoá `devicePixelRatio ≤ 1.25` trên mobile, tắt PMREM nặng ở preset Thấp/Trung bình.
2. **8 Lỗi QA tìm thấy trên bản live `v1.0.0`**:
   - **QA-1**: Wave 1 quá thụ động (đứng yên 10 giây không mất 1 giọt máu) do trụ nước `(0,0)` chặn đường lao của quái → dịch/giảm bán kính trụ nước hoặc cho quái né chướng ngại + tấn công chủ động hơn sau 3.5s.
   - **QA-2**: Quái thường không có thanh máu → thêm thanh máu mini gọn phía trên quái.
   - **QA-3**: Khi trình duyệt không có WebGL (`Error creating WebGL context.`), bấm "Đóng" xong thành màn hình xanh đen trống trơn → hiển thị panel hướng dẫn bật Hardware Acceleration + nút tải lại.
   - **QA-4**: `half_tyre` ở cạnh dưới giữa (`z: +4.2`) bị kẹt/cắt vào khe giữa 2 khối bó vỉa bê tông → chỉnh lại toạ độ/bó vỉa cho khớp sạch.
   - **QA-5**: Thanh `Máu đội` phía trên giữa đè lên chữ graffiti `SLINGBRAWL` trên màn 16:9 desktop (`1280×720`) → dịch HUD hoặc bố cục graffiti gọn lại.
   - **QA-6**: Màn `Chọn 3 nhân vật` có lưới `7 + 1` lẻ loi và thiếu mô tả kỹ năng Bắn/Đụng + chỉ số HP → chuyển lưới `4 × 2` cân đối + thẻ tóm tắt chỉ số & kỹ năng rõ ràng.
   - **QA-7**: Màn hình điện thoại ngang thấp (`740×360`) bị mất chỉ số `Đã hạ` và dòng gợi ý dưới đáy bị xuống 2 dòng đè lên bó vỉa → rút gọn HUD ngang 1 dòng duy nhất, ẩn dòng gợi ý sau cú bắn đầu tiên.
   - **QA-8**: Các màn hình đang ẩn vẫn mount sẵn ~70+ nút (gồm cả placeholder `0 Xu`) trong DOM ngay từ Title screen → chỉ render màn hình đang active (hoặc `hidden` sạch) để giảm overhead DOM/accessibility.
   - **Bonus (từ báo cáo P13)**: Sửa ghi chú phát hành "10+ hero" thành đúng "8 nhân vật (6 có sẵn, 2 mở khoá)".
