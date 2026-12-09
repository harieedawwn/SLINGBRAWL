# SLINGBRAWL (BẬT NẢY) — MASTER GAME DESIGN DOCUMENT (3D EDITION)

> **Trạng thái:** Tài liệu thiết kế chính (Living Spec — có thể điều chỉnh linh hoạt trong quá trình phát triển).
> **Tên tiếng Anh:** SLINGBRAWL | **Tên tiếng Việt đề xuất:** Bật Nảy
> **Thể loại:** 3D Action Roguelite / Vật lý Bi-A Đội hình (Pinball Squad Brawler)
> **Nền tảng mục tiêu:** PC / Web / Mobile (Cross-platform friendly)

## 1. Tầm nhìn cốt lõi & Lý do game gây nghiện
- **Xương sống an toàn (Anchor):** Action Roguelite vòng lặp ngắn 12–15 phút (cùng DNA với *Brotato*, *BALL x PIT*, *Thronefall*, *Brawl Stars*).
- **Cú twist cốt lõi:** Điều khiển đội hình 3 nhân vật thú tròn **Mochi-Orb 3D** — kéo ngược thả bắn như ná cao su, nảy tường như bi-a và **tông trúng đồng đội để kích hoạt Kỹ năng va chạm (Bump Trigger)**, nối chuỗi phản ứng dây chuyền bùng nổ.
- **Trần kỹ năng cao (Easy to learn, hard to master):** Vào chơi hiểu trong 3 giây (kéo ngắm → thả bắn), nhưng muốn chơi giỏi phải làm chủ góc nảy tường (Bank Shot), chuyền bi 2–3 nhịp (Double-Bump), đánh sau lưng quái cầm khiên, và phối thẻ nâng cấp phá luật vật lý.
- **Tệp người chơi:** Cân bằng Nam – Nữ (tạo hình thú tròn dễ mến, bối cảnh đường phố năng động tươi sáng, cảm giác va chạm đã tay, không bạo lực u ám hay kiểu robot nâng cấp sức mạnh sáo rỗng).

## 2. Định hướng đồ họa 3D & Kỹ thuật tối ưu Rig
Xem trọn bộ 8 ảnh chuẩn tại `02_visual_references/01_final_3d_production/`:
- **Phong cách:** Stylized 3D Street-Arcade (PBR Soft-Matte Vinyl, ánh sáng ngoài trời rõ khối, Rim Light tách nhân vật khỏi mặt sân, bóng tiếp đất AO sắc nét).
- **Camera:** 3/4 Isometric cố định, góc nghiêng `45°–50°`, FOV hẹp `28°–32°` để giữ cảm giác mô hình 3D chắc khối và căn góc bi-a chính xác.
- **Rig nhân vật siêu gọn (1-Sphere Rig):**
  - Mỗi nhân vật chỉ gồm **1 khối cầu/trứng Mochi-Orb + 1 điểm gắn phụ kiện (Hat Socket) + Face Atlas 2×2** (4 biểu cảm: Bình thường, Kéo ngắm, Đang bay, Bị va chạm).
  - Không cần xương tay chân phức tạp; toàn bộ độ sống động đến từ biến dạng **Squash & Stretch** theo vector vận tốc và lực kéo (tham khảo `03_animation_3d_capy_squash_stretch.jpg`).
- **Lõi vật lý tách rời lớp hiển thị:** Dù hiển thị 3D, toàn bộ tính toán va chạm chạy trên **mặt phẳng 2D (Circle-Circle & Circle-AABB)** trên trục XZ để nhẹ, mượt, chính xác và không bao giờ lỗi lật trục hay xuyên tường.

## 3. Cơ chế chiến đấu cốt lõi
- **Nhịp chơi Tactical Real-Time (Slow-Mo Aim):**
  - Trận đấu diễn ra thời gian thực; khi giữ kéo ngắm, thời gian tự chậm lại còn `15%` trong tối đa `2 giây`.
  - Đội có `3 Lượt bắn (Charges)` hồi liên tục theo thời gian (hoặc chuyển sang **Theo lượt nhanh** theo `03_fallback_master_plan.md` nếu muốn nhịp chiến thuật rõ hơn).
- **Quy tắc 2 tầng kỹ năng trên mỗi nhân vật:**
  1. **Kỹ năng bắn (Launch Skill):** Kích hoạt khi người chơi tự kéo-bắn nhân vật đó.
  2. **Kỹ năng va chạm (Bump Trigger):** Kích hoạt ngay tại điểm va chạm khi bị đồng đội tông trúng, đồng thời bật cả hai nhân vật ra theo góc vật lý.
- **Hệ thống Chuỗi (Chain) & Cảm giác tay (Juice):**
  - Tông 1 đồng đội: `Chuỗi x2` (+30% sát thương).
  - Tông 2 đồng đội: `Chuỗi x3` (+60% sát thương + hồi 1 lượt bắn).
  - Tông ≥3 đồng đội/lò xo: `Tăng tốc cực đại` (+100% sát thương, phá khiên).
  - **Hit-Stop phân cấp:** Quái thường `20ms`, đồng đội `50ms`, Chuỗi x3/Trùm `90–120ms`.
  - **Âm thanh ngũ cung:** Mỗi lần nảy trong cùng 1 chuỗi nâng cao độ theo thang âm ngũ cung (`C5 → D5 → E5 → G5 → A5 → C6`).

## 4. Đội hình nhân vật (6 Khởi đầu + Mở rộng)
Chi tiết chỉ số, tên tiếng Việt và mô tả nằm trong `01_docs/02_vietnamese_copy_guide.md` và `03_starter_data_templates/heroes_vi.json`:
1. **Bánh Quy** *(Shiba — Đột kích)*: Nặng, xuyên mục tiêu đầu; bị tông đẩy đồng đội tăng +40% tốc độ.
2. **Capy** *(Capybara — Gom quái)*: Hút gom quái gần đường bay; bị tông tạo sóng đẩy ngược đạn quái.
3. **Hồng Đào** *(Axolotl — Hỗ trợ)*: Lướt cong nhẹ; bị tông tung sơn làm trơn mặt sân.
4. **Mực** *(Mèo đen trắng — Tốc độ)*: Chí mạng sau lưng; bị tông nhân đôi sát thương va chạm kế tiếp.
5. **Cốm** *(Ếch xanh — Khống chế)*: Để lại vệt lạnh; bị tông nổ vòng băng đóng cứng quái thành bi phụ.
6. **Tia** *(Rái cá xanh — Nảy tường)*: Không giảm tốc 3 lần nảy tường đầu; bị tông phóng tia sét nối giữa 2 đồng đội.

## 5. Sân đấu (Biomes), Quái vật & Trùm
- **Sân 1 — Sân Thượng (`01_gameplay_3d_rooftop_hud.jpg`):** Bê tông cân bằng, 4 góc lốp xe nảy mạnh. Trùm: **Vua Bình Xịt** (Phase 1 phun bùn & gọi Bình Sơn; Phase 2 cuộn cầu sắt lăn bật tường, choáng sau khi đập tường).
- **Sân 2 — Hẻm Chảo Nóng (`05_biome2_sizzle_alley_3d.jpg`):** Vũng dầu tăng tốc trượt, tường nắp chảo lò xo. Quái mới: Chai Tương Ớt, Bánh Bao Hơi. Trùm: **Chảo Gang Khổng Lồ**.
- **Sân 3 — Quảng Trường Băng (`06_biome3_frostbite_plaza_3d.jpg`):** Ma sát thấp, quái đóng băng trượt như bi-a gây vỡ băng dây chuyền. Trùm: **Người Tuyết Bê Tông**.
- **Sân 4 & 5 (Mở rộng sau khi lõi 3 sân hoàn thiện):** Xưởng Đồng Hồ (bánh răng đổi hướng) & Lõi Thiên Thạch (tường tăng tốc + cổng xuyên tường).

## 6. Thẻ nâng cấp (Relics), Sân Chung & Chơi lâu dài
- **Thẻ nâng cấp (`07_ui_relic_draft_cards_3d.jpg`):** 18–24 thẻ chia 3 bậc (Thường / Hiếm / Cực hiếm) can thiệp trực tiếp vào vật lý (Dây Thun Nối, Lốp Tăng Tốc, Bi Khổng Lồ, Tường Nam Châm, Bản Sao Bóng Mờ, Sét Dây Chuyền...).
- **Sảnh Sân chung (`08_hub_brawl_clubhouse_3d.jpg`):** Máy Arcade *Thử thách ngày*, Máy quay đồ ngoại hình (mũ, vệt bay, hiệu ứng va chạm — hoàn toàn bằng Xu trong game), Kệ thành tích và Bệ phóng vào trận.
- **Endgame 100+ giờ:** Cấp khó `1 → 10/15`, Thử thách ngày theo seed `YYYYMMDD`, Chế độ Vô tận, Chơi 2 người (Local hoặc Co-op), và Đấu đội hình bất đồng bộ (tùy chọn mở rộng khi có backend).
