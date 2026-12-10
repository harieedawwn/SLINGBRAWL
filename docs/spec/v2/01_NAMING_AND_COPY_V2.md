# Bảng Đặt Tên & Ngôn Ngữ v2.0 (Chống AI Slop)

## Nguyên Tắc Đặt Tên
1. **Tự nhiên, gọn, người Việt gọi hàng ngày** — không cố dịch gượng hay bịa tên dễ thương giả tạo (*Bánh Quy*, *Cốm*, *Tia*, *Hẻm Chảo Nóng*, *Quảng Trường Băng*).
2. **Không ghép màu + hiệu ứng kiểu AI** — tuyệt đối KHÔNG viết *"Sét tím"*, *"Lửa xanh"*, *"Băng trắng"*. Hiệu ứng cơ bản cứ gọi thẳng là `Sét`, `Lửa`, `Băng`, `Khiên`.
3. **Tên ngầu/có phong cách chỉ dành cho cấp Tiến Hoá hoặc Cực Phẩm (Epic)** — ví dụ: `Lôi Thần`, `Lôi Điểu`, `Huyết Chiến`, `Bão Tuyết`, `Phân Thân`, `Hố Đen`.

---

## 1. Nhân Vật (8 Heroes — giữ `id` cũ trong JSON nếu tiện migration, chỉ đổi `name` hiển thị)
| Mã cũ / Tên cũ (v1.0) | Tên mới (v2.0) | Vai trò ngắn |
|---|---|---|
| Capy | **Capy** | Đỡ đòn / Mở combat |
| Bánh Quy | **Shiba** | Húc phá giáp / Đẩy lùi |
| Hồng Đào | **Axolotl** | Hồi máu / Tích giáp |
| Mực | **Mèo Đen** | Tốc độ / Xuyên quái |
| Cốm | **Ếch Xanh** | Kéo dài chuỗi nảy / Giật kéo |
| Tia | **Rái Cá** | Gọi sét / Đánh lan |
| Bọ Đồng *(mở khoá)* | **Bọ Cánh Cứng** | Phản sát thương / Càng đâm |
| Gấu Đỏ *(mở khoá)* | **Gấu Trúc Đỏ** | Bom nảy / Quét đàn |

---

## 2. Màn Chơi (Biomes)
| Tên cũ (v1.0) | Tên mới (v2.0) | Bối cảnh |
|---|---|---|
| Sân Thượng | **Sân Thượng** | Giữ nguyên |
| Hẻm Chảo Nóng | **Chợ Đêm** | Sạp đồ ăn, chảo dầu, xửng hấp |
| Quảng Trường Băng | **Sân Băng** | Mặt sân trơn, cột băng, lốp tuyết |

---

## 3. Quái Thường & Boss
| Tên cũ (v1.0) | Tên mới (v2.0) | Ghi chú |
|---|---|---|
| Bình Sơn | **Bình Sơn** | Giữ nguyên |
| Bùn Nhựa | **Bùn Nhựa** | Giữ nguyên |
| Golem Nắp Thùng | **Golem Nắp Thùng** | Giữ nguyên |
| Pháo Chạy | **Pháo Chạy** | Giữ nguyên |
| Chai Tương Ớt | **Chai Tương Ớt** | Giữ nguyên |
| Bánh Bao Hơi | **Bánh Bao** | Bỏ chữ "Hơi" |
| Vua Bình Xịt | **Vua Bình Xịt** | Boss 1 — Giữ nguyên |
| Chảo Gang Khổng Lồ | **Vua Chảo** | Boss 2 — Gọn, mạnh |
| Người Tuyết Bê Tông | **Quái Vật Lông Tuyết** | Boss 3 — Đúng chất |

---

## 4. Chế Độ Chơi (Game Modes)
- **Chơi Thường** (Standard Run — 3 màn, 15 đợt)
- **Hỗn Loạn** *(Thay thế hoàn toàn "Thử thách ngày")* — Cộng dồn thẻ vô hạn, Tiến Hoá Cộng Hưởng, đàn quái đông gấp 1.5–2×.

---

## 5. Danh Sách 36 Thẻ Nâng Cấp (Relics — Mở Rộng từ 24 → 36)
*Mọi thẻ đều hỗ trợ `stackable: true` trong chế độ Hỗn Loạn (và tối đa 3 tầng ở Chơi Thường).*

### Nhóm Tấn Công & Nguyên Tố (12 thẻ)
1. **Sét** *(Common)* — Đụng quái giật 1 tia sét sang 1 mục tiêu gần nhất (`+28` sát thương/tầng).
2. **Lửa** *(Common)* — Để lại vệt cháy dưới chân khi bay, thiêu đốt quái chạm phải (`18/s` trong 3s).
3. **Băng** *(Common)* — Đụng quái làm chậm 35% trong 2.5s; 3 tầng đóng băng 1.5s.
4. **Đinh Tán** *(Common)* — `+22%` sát thương va chạm trực diện.
5. **Nặng Đô** *(Common)* — Tăng 18% khối lượng & lực đẩy lùi, đụng quái vào tường gây thêm `+35` sát thương.
6. **Gai Nhọn** *(Rare)* — Khi đội nhận sát thương, phản lại 40% vào toàn bộ quái đang gần.
7. **Sóng Xung Kích** *(Rare)* — Cú va chạm đầu tiên mỗi phát bắn nổ vòng tròn lan bán kính `2.2u`.
8. **Chí Mạng** *(Rare)* — `+18%` tỉ lệ chí mạng (`×1.75` sát thương), cộng dồn tốt với chuỗi nảy.
9. **Bộc Phá** *(Rare)* — Quái bị hạ nổ tung gây `45` sát thương lan ra xung quanh.
10. **Tia Lửa Điện** *(Rare)* — Đụng đồng đội phóng 1 đường sét nối giữa 2 nhân vật, cắt ngang quái ở giữa.
11. **Lôi Điểu** *(Epic)* — Sau mỗi `5` lần nảy trong 1 cú bắn, gọi chim sét lướt ngang sân quét sát thương toàn tuyến.
12. **Lôi Thần** *(Epic)* — Cú bắn ở mốc chuỗi `×8+` giáng cột sét thẳng xuống 3 quái nhiều máu nhất (`160` sát thương/cột).

### Nhóm Nảy, Tốc Độ & Quỹ Đạo (10 thẻ)
13. **Lò Xo** *(Common)* — `+15%` độ nảy tường & lốp xe, giữ vận tốc lâu hơn.
14. **Bánh Xe Trơn** *(Common)* — Giảm 18% ma sát mặt sân, lăn xa hơn rõ rệt.
15. **Đà Tăng Tốc** *(Common)* — Mỗi lần nảy tường tăng thêm `+10%` sát thương cho cú bắn đó (tối đa +60%).
16. **Nam Châm** *(Rare)* — Khi bay chậm lại, hơi hút nhẹ về phía quái gần nhất để vớt thêm va chạm.
17. **Nảy Kép** *(Rare)* — Nhân vật bắn ra có thêm 1 lần "bật tăng tốc" miễn phí khi nảy vào lốp xe.
18. **Bóng Ma** *(Rare)* — 0.45s đầu sau khi bắn có thể bay xuyên qua quái thường (vẫn gây sát thương) để chọc sâu vào hàng sau.
19. **Phân Thân** *(Epic)* — Cú bắn đầu tiên của mỗi đợt tách thêm 1 bóng ảo gây 55% sát thương cùng hướng lệch ±18°.
20. **Hố Đen** *(Epic)* — Tại điểm nhân vật dừng hẳn, tạo xoáy hút toàn bộ quái trong bán kính `2.8u` vào giữa trong 1.2s.
21. **Chuyển Hạng** *(Rare)* — Đụng đồng đội giúp đồng đội trượt mạnh hơn 35% và kích hoạt lại nội tại Đụng.
22. **Đạn Lạc** *(Common)* — Mỗi lần nảy lốp bắn ra 2 mảnh vụn nhỏ nhắm ngẫu nhiên vào quái (`20` sát thương/mảnh).

### Nhóm Lượt Bắn, Máu & Đánh Đổi (8 thẻ)
23. **Bình Máu** *(Common)* — Hồi ngay 25% Max HP và tăng `+40` Max HP đội.
24. **Khiên** *(Common)* — Đầu mỗi đợt nhận `45` Giáp (hấp thụ sát thương trước máu thật).
25. **Đạn Dự Phòng** *(Common)* — `+2` lượt bắn tối đa cho mọi đợt.
26. **Tái Nạp Nhanh** *(Rare)* — Hoàn `+1` lượt bắn ngay khi đạt chuỗi `×5` (mỗi lượt tối đa 1 lần, cộng dồn với thưởng gốc).
27. **Hút Máu** *(Rare)* — Hạ 3 quái hồi `4%` Max HP đội.
28. **Huyết Chiến** *(Epic)* — Khi bắn bằng Đánh Đổi Máu (hết lượt), phát bắn đó gây **×1.8 sát thương** và giảm 4% lượng máu phải trích.
29. **Cố Thủ** *(Rare)* — Dưới 40% HP, toàn đội tăng `+30%` sát thương và `+20%` tốc độ bắn.
30. **Giáp Phản Lực** *(Epic)* — Khi Khiên bị vỡ, đẩy văng toàn bộ quái xung quanh và làm choáng 1.2s.

### Nhóm Kinh Tế & Tiện Ích (6 thẻ)
31. **Túi Xu** *(Common)* — `+25%` Xu rơi từ quái và thưởng Par cuối đợt.
32. **Thẻ Giảm Giá** *(Common)* — Giảm 20% giá mọi món trong Cửa Hàng.
33. **Mắt Đại Bàng** *(Common)* — Đường ngắm dự đoán dài thêm 50% và hiện rõ góc nảy lần thứ 2.
34. **Hộp Quà** *(Rare)* — Đầu mỗi màn chơi (Biome mới) tặng miễn phí 1 lượt chọn thẻ Common/Rare.
35. **Đổi Bài Miễn Phí** *(Common)* — Cho 2 lượt đổi lại (reroll) miễn phí ở mỗi màn chọn thẻ và Cửa Hàng.
36. **Kho Báu** *(Epic)* — Cứ mỗi `100 Xu` đang giữ trong túi, toàn đội tăng `+6%` sát thương (tối đa +60%).

---

## 6. 6 Tiến Hoá Cộng Hưởng (Synergy Evolutions — Xuất Hiện Khi Đủ Cặp Thẻ)
| Tên Tiến Hoá | Điều kiện ghép | Hiệu ứng "Phá Màn" |
|---|---|---|
| **Bão Sét** | `Sét` (≥2) + `Lò Xo` (≥1) | Mọi cú nảy tường phóng 3 tia sét nối chuỗi toàn sân. |
| **Biển Lửa** | `Lửa` (≥2) + `Bộc Phá` (≥1) | Quái chết tạo vùng lửa lớn 4s, tự kích nổ lan tiếp nếu quái khác chết trong lửa. |
| **Bão Tuyết** | `Băng` (≥2) + `Sóng Xung Kích` (≥1) | Đóng băng quái xong sẽ vỡ băng gây sát thương diện rộng và trượt băng đụng quái khác. |
| **Cuồng Huyết** | `Huyết Chiến` (≥1) + `Hút Máu` (≥1) | Bắn quá hạn bằng máu vừa gây ×2 sát thương vừa hút lại 50% lượng máu vừa trích nếu hạ ≥ 2 quái. |
| **Vũ Điệu Phân Thân** | `Phân Thân` (≥1) + `Nảy Kép` (≥1) | Mỗi lần nảy lốp xe sinh thêm 1 bóng phụ (tối đa 3 bóng cùng lúc trên sân). |
| **Hố Đen Tử Thần** | `Hố Đen` (≥1) + `Chí Mạng` (≥1) | Xoáy Hố Đen gom quái vào tâm rồi tự kích nổ Chí Mạng ×2.2 sát thương. |
