# KẾ HOẠCH DỰ PHÒNG TOÀN TẬP — GAME "BẬT NẢY" (SLINGBRAWL)

> **Mục đích tài liệu (Bản Dự Phòng Độc Lập — Fallback of Fallbacks):**
> Đây là bản kế hoạch thiết kế hoàn chỉnh và độc lập cho toàn bộ game **Bật Nảy**. Tài liệu này được dùng làm **phương án dự phòng tuyệt đối**: bất kỳ hạng mục nào trong bản kế hoạch 3D đầy đủ gặp khó khăn về kỹ thuật, tốn quá nhiều công sức, hoặc làm chậm tiến độ, có thể rút xuống dùng đúng phần tương ứng trong file này — hoặc dùng trọn bộ file này để làm ra một phiên bản game hoàn chỉnh, nhẹ, chắc chắn chạy mượt mà vẫn giữ nguyên tinh thần và độ cuốn của bản gốc.

## 1. Bốn thứ bất biến & Ma trận rút gọn 3 tầng

Dù hạ xuống mức dự phòng thấp nhất, **4 yếu tố cốt lõi** sau không được bỏ:
1. Thao tác kéo-ngược thả-bắn nhân vật khối tròn + vật lý nảy tường mượt.
2. Tông trúng đồng đội để kích hoạt **Kỹ năng va chạm** và nối **Chuỗi (x2, x3, x4...)**.
3. Phản hồi va chạm có lực (**Hit-Stop**, co giãn **Squash & Stretch**, âm thanh tăng cao độ theo chuỗi).
4. Chọn **Thẻ nâng cấp** giữa các đợt quái + hệ thống mở khóa để chơi lâu dài.

### Ma trận rút gọn 3 tầng (Tụt từng nấc khi cần)

| Hạng mục | Tầng A (Bản gốc 3D đầy đủ) | Tầng B (Dự phòng 1 — 3D/2.5D nhẹ) | Tầng C (Dự phòng tuyệt đối — 2D thuần) |
| :--- | :--- | :--- | :--- |
| **Đồ họa & Engine** | 3D PBR đầy đủ (Unity / Godot 3D) | 3D Low-Poly / Three.js góc nhìn cố định, không bóng động nặng | 2D Top-Down / Canvas thuần (góc nhìn từ trên xuống, giả lập độ dày bằng bóng đổ) |
| **Nhân vật** | Model 3D Mochi-Orb có BlendShape | Khối cầu 3D cơ bản + 1 khối tai/mũ + texture mặt 2D dán lên | Hình tròn 2D vẽ tay/vector + mắt đổi biểu cảm + co giãn theo trục `scaleX / scaleY` |
| **Vật lý** | Vật lý 3D đầy đủ | Lõi vật lý **2D hình tròn** chạy trên mặt phẳng XZ, chỉ dựng hình 3D lên trên | Vật lý 2D hình tròn thuần (Circle-Circle & Circle-AABB tự viết hoặc Matter.js / Rapier2D) |
| **Nhịp chiến đấu** | Thời gian thực + Slow-Mo 85% khi kéo ngắm | Thời gian thực nhẹ, quái đi chậm đều | **Lượt bắn nhanh (Hybrid Turn):** Bắn 1 phát → đợi hết nảy → quái đi 1 bước & ra đòn |
| **Sân đấu** | 5 Sân đấu có địa hình biến đổi 3D | 3 Sân đấu cố định với vùng mặt sàn đặc biệt (dầu/băng) | 3 Sân đấu đổi bảng màu + 1 thông số vật lý mặt sàn (ma sát / lực nảy) |
| **Sảnh Sân chung** | Sảnh 3D có nhân vật chạy nhảy tự do | Sảnh nền tĩnh 3D + 3 nhân vật đứng nhún ở giữa | Màn hình Menu 2D gọn với 5 nút lớn + khung hiển thị đội hình |
| **Chế độ Online** | Đấu đội hình (Server) + Co-op Online | Bảng xếp hạng đơn giản | **100% Offline:** Thử thách ngày theo seed ngày `YYYYMMDD` + Chơi 2 người chung máy (Pass & Play) |
| **Âm thanh** | Bộ Foley thu âm + Nhạc nền nhiều lớp | File âm thanh ngắn (SFX) miễn phí | **Âm thanh tạo bằng code (Web Audio Synth):** tiếng nảy, va chạm, nốt ngũ cung leo thang, 0MB dung lượng |

## 2. Cốt truyện & Bối cảnh dự phòng (Không cần cắt cảnh nặng)

Bối cảnh được kể gọn qua **1 màn giới thiệu ngắn (3 khung chữ khi vào game lần đầu)**, **1 câu thoại trước khi gặp Trùm**, và **mô tả trong Sổ tay**:

- **Tiền đề:** Thành phố Sân Thượng nổi tiếng với môn thể thao đường phố **Bật Nảy** — nơi các biệt đội thú tròn dùng độ đàn hồi để thi đấu trên các sân thượng. Một ngày nọ, đám quái **Bùn Xịt** từ các thùng sơn bỏ hoang tràn lên, làm mặt sân dính bết và cướp mất các sân đấu quen thuộc.
- **Mục tiêu người chơi:** Dẫn dắt đội hình 3 nhân vật dọn sạch 3 khu vực sân thượng bị chiếm đóng, đánh bại 3 tên Trùm cầm đầu để mở lại Giải Đấu Sân Thượng và mở khóa chế độ Vô tận.
- **Lời thoại ngắn trước Trùm (1 câu duy nhất, bình thường, không dài dòng):**
  - *Vua Bình Xịt:* `Sân thượng này giờ thuộc về đội sơn. Đừng hòng nảy qua đây.`
  - *Chảo Gang Khổng Lồ:* `Bước vào bếp là phải chịu nóng. Coi chừng trượt chân.`
  - *Người Tuyết Bê Tông:* `Đứng yên hết đi. Trời lạnh thế này chạy nhảy làm gì.`

## 3. Cơ chế chiến đấu & Thông số vật lý chuẩn (Chống lỗi kẹt góc)

Dù dùng Tầng A, B hay C, **toàn bộ logic tính va chạm nên chạy trên mặt phẳng 2D** (hình tròn va chạm hình tròn và tường chữ nhật) để dễ kiểm soát, không bị lỗi lật trục hay xuyên tường.

### Hai phương án nhịp chơi (chọn 1)
- **Phương án 1 (Ưu tiên — Thời gian thực làm chậm):** Quái di chuyển liên tục với tốc độ vừa phải. Khi người chơi giữ chuột/ngón tay kéo ngắm, tốc độ game chậm lại còn `0.15x` trong tối đa 2 giây. Có 3 lượt bắn (Charge), hồi 1 lượt mỗi 2,5 giây.
- **Phương án 2 (Dự phòng tuyệt đối — Theo lượt nhanh):** Dễ code và dễ cân bằng nhất.
  1. Người chơi kéo-bắn 1 nhân vật bất kỳ trong đội 3 người.
  2. Nhân vật bay, nảy tường, tông đồng đội kích hoạt kỹ năng cho đến khi tất cả đứng yên.
  3. Toàn bộ quái trên sân thực hiện 1 hành động (tiến lên 1 bước, bắn đạn hoặc phát nổ).
  4. Lặp lại cho đến khi hết quái trong đợt.

### Quy tắc kỹ thuật chống lỗi vật lý (Bắt buộc)
- **Tốc độ tối thiểu (`v_stop`):** Khi vận tốc `< 25 px/s` (hoặc đơn vị tương đương), ép vận tốc về `0` ngay để tránh nhân vật trôi lờ đờ làm người chơi phải chờ.
- **Giới hạn thời gian 1 cú bắn:** Tối đa `4 giây` hoặc `15 lần nảy` — quá ngưỡng này sẽ tăng ma sát gấp 3 lần để dừng hẳn, chống kẹt vòng lặp vô hạn.
- **Chống kẹt giữa 2 vật thể:** Nếu 2 nhân vật hoặc quái bị chồng hitbox (`distance < r1 + r2`), đẩy tách ngay lập tức theo vector pháp tuyến trước khi tính vận tốc mới.
- **Hit-Stop & Cảm giác tay:**
  - Tông quái thường: dừng hình `20ms`.
  - Tông đồng đội (kích hoạt kỹ năng va chạm): dừng hình `50ms`, rung màn hình nhẹ `3px`.
  - Chuỗi x3 trở lên hoặc hạ Trùm: dừng hình `90ms`, rung `6px`.

### Hệ thống Chuỗi (Chain)
- Tông 1 đồng đội trong 1 cú bắn: `Chuỗi x2` (+30% sát thương va chạm cho cú bắn đó).
- Tông 2 đồng đội: `Chuỗi x3` (+60% sát thương + hồi 1 lượt bắn nếu chơi thời gian thực, hoặc tặng thêm 1 cú bắn phụ nếu chơi theo lượt).
- Tông từ 3 lần va chạm đồng đội trở lên: `Tăng tốc cực đại` (+100% sát thương, phá bỏ giáp trước của Golem trong cú bắn đó).

## 4. Bộ 8 nhân vật hoàn chỉnh (4 Khởi đầu + 4 Mở khóa)

Mỗi nhân vật có đúng **4 thông số cơ bản** (Máu, Trọng lượng, Độ nảy, Tốc độ bắn tối đa) và **2 kỹ năng**.

### 4 Nhân vật khởi đầu (Có sẵn ngay khi vào game)

| Tên | Vai trò | Chỉ số (Máu / Nặng / Nảy / Tốc) | Kỹ năng bắn (Tự bắn) | Kỹ năng va chạm (Bị đồng đội tông) |
| :--- | :--- | :--- | :--- | :--- |
| **Bánh Quy** *(Shiba)* | Đột kích | 120 / Nặng / 0.8 / TB | Lao xuyên mục tiêu đầu tiên, đẩy lùi mạnh | Đẩy đồng đội bay nhanh thêm +40% tốc độ |
| **Mực** *(Mèo đen)* | Tốc độ | 95 / Nhẹ / 0.95 / Cao | Gây x2 sát thương khi đánh sau lưng quái | Tăng x2 sát thương cho cú va chạm kế tiếp (1,5s) |
| **Cốm** *(Ếch xanh)* | Khống chế | 110 / TB / 0.85 / TB | Để lại vệt lạnh làm chậm quái đi qua | Nổ vòng băng bán kính nhỏ, đóng băng quái 2 lượt (hoặc 3s) |
| **Tia** *(Rái cá)* | Nảy tường | 90 / Rất nhẹ / 1.05 / Cao | Không giảm tốc trong 3 lần nảy tường đầu | Bắn 1 tia điện thẳng nối giữa 2 đồng đội, giật quái ở giữa |

### 4 Nhân vật mở khóa (Chơi lâu dài để lấy)

| Tên | Cách mở khóa | Vai trò | Kỹ năng bắn (Tự bắn) | Kỹ năng va chạm (Bị đồng đội tông) |
| :--- | :--- | :--- | :--- | :--- |
| **Capy** *(Chuột lang)* | Hạ Trùm Sân Thượng | Gom quái | Hút nhẹ quái trong tầm gần về phía đường bay | Tạo sóng đẩy lùi toàn bộ quái và đạn quanh mình |
| **Hồng Đào** *(Axolotl)* | Hạ Trùm Hẻm Chảo Nóng | Hỗ trợ | Bẻ cong đường bay nhẹ khi chạm tường đầu tiên | Tung vòng sơn làm giảm ma sát khu vực xung quanh |
| **Bọ Đồng** *(Bọ cánh cứng)* | Hạ Trùm Quảng Trường Băng | Chống chịu | Miễn nhiễm làm chậm từ Bùn Nhựa | Biến thành lò xo bật đồng đội mạnh x1.8 + tạo 20 giáp ảo |
| **Gấu Đỏ** *(Gấu trúc đỏ)* | Đạt Chuỗi x5 một lần | Gây nổ | Nổ lan diện rộng tại điểm va chạm đầu tiên | Đặt 1 quả pháo mini tại chỗ, nổ sau 1 giây |

## 5. Thiết kế 3 Sân đấu (Biomes) — Dễ làm, đổi cảm giác rõ rệt

Tất cả sân đấu dùng chung **1 khung chữ nhật chuẩn** (tỉ lệ `16:10` hoặc `4:3`), chỉ thay đổi bảng màu, chướng ngại tĩnh và 1 luật mặt sàn:

1. **Sân 1 — Sân Thượng (Cân bằng):**
   - Ma sát chuẩn (`1.0`).
   - Có **4 cục Lốp Xe** đặt ở 4 góc hoặc 2 bên tường: chạm vào lốp xe nảy bật với hệ số `1.35x` tốc độ.
2. **Sân 2 — Hẻm Chảo Nóng (Tốc độ cao):**
   - Ma sát chuẩn (`1.0`), nhưng trên sân sinh ngẫu nhiên **3 Vũng Dầu hình tròn**.
   - Nhân vật hoặc quái đi qua Vũng Dầu được tăng tốc `1.3x` và giảm ma sát còn `0.4` (chỉ cần kiểm tra khoảng cách tới tâm vòng tròn).
   - 2 tường bên có **Nắp Chảo Lò Xo** (bật mạnh `1.4x`).
3. **Sân 3 — Quảng Trường Băng (Trượt & Phản ứng dây chuyền):**
   - Toàn sân có ma sát thấp (`0.55`), mọi cú bắn đều đi xa hơn hẳn.
   - Giữa sân có **1 cột Đài Phun Nước đóng băng** (hình tròn cố định để đánh góc Bank Shot).
   - Quái bị đóng băng sẽ chuyển trạng thái trượt tự do: tông trúng sẽ đẩy nó bay đi gây sát thương cho quái khác trên đường trượt.

## 6. Hệ thống Quái vật & 3 Trùm (AI đơn giản, dễ đọc)

### 6 Loại quái (dùng chung và phối hợp dần qua 3 sân)

| Tên quái | Máu gốc | Hành vi AI (rất gọn) | Cách khắc chế |
| :--- | :--- | :--- | :--- |
| **Bình Sơn** | 40 | Đi thẳng chậm về phía đồng đội gần nhất, chạm vào gây 10 sát thương. | Bắn trực diện hoặc nối chuỗi dọn hàng loạt. |
| **Bùn Nhựa** | 70 | Di chuyển rất chậm; ai tông thẳng vào bị giảm 70% tốc độ ngay lập tức. | Bắn vòng qua hoặc tông quái khác văng vào nó. |
| **Golem Nắp Thùng** | 90 | Luôn quay mặt về phía nhân vật gần nhất. Chặn 100% sát thương phía trước (góc 120°). | Bắn nảy tường (Bank Shot) đánh từ sau lưng. |
| **Pháo Chạy** | 35 | Chạy nhanh áp sát, hiện vòng tròn đỏ đếm ngược rồi nổ gây 25 sát thương diện rộng. | Tông mạnh đẩy nó bay ngược về phía đám quái khác. |
| **Chai Tương Ớt** *(Sân 2+)* | 55 | Khi chết để lại 1 vũng cay tồn tại 2 lượt (gây 8 sát thương nếu dừng chân trong đó). | Hạ nó ở mép sân hoặc bắn xuyên qua không dừng lại. |
| **Bánh Bao Hơi** *(Sân 2+)* | 80 | Cứ mỗi 2 lượt xì hơi đẩy lùi mọi nhân vật xung quanh (không gây sát thương nhưng phá vị trí). | Hạ sớm bằng Bánh Quy hoặc Mực đánh sau lưng. |

### 3 Trùm (Boss) — Mỗi Trùm 2 giai đoạn rõ ràng

1. **Vua Bình Xịt** *(Trùm Sân 1 — 450 HP):*
   - *Giai đoạn 1 (100%–50% HP):* Phun 2 vũng Bùn Nhựa lên sàn + gọi 2 Bình Sơn mỗi 2 lượt.
   - *Giai đoạn 2 (<50% HP):* Hiện mũi tên đỏ báo trước hướng lăn trong 1 giây, rồi tự lăn nảy 2 lần khắp sân. Sau khi dừng sẽ bị **choáng 1 lượt** (nhận thêm +50% sát thương).
2. **Chảo Gang Khổng Lồ** *(Trùm Sân 2 — 650 HP):*
   - *Giai đoạn 1:* Tạo 2 vệt lửa thẳng cắt ngang sân (báo đỏ trước 1 giây) + gọi Chai Tương Ớt.
   - *Giai đoạn 2:* Tự xoay tại tâm sân, hút nhẹ đội hình vào gần rồi đập sóng đẩy văng ra tường.
3. **Người Tuyết Bê Tông** *(Trùm Sân 3 — 850 HP):*
   - *Giai đoạn 1:* Ném 2 Khối Băng trượt thẳng trên sân (người chơi có thể né rồi tông ngược khối băng đó đập lại vào Trùm để gây sát thương cực lớn).
   - *Giai đoạn 2:* Tạo lớp giáp băng dày (chỉ vỡ khi dính đòn Chuỗi x2 trở lên hoặc bị Khối Băng đập trúng).

## 7. Bộ 24 Thẻ nâng cấp (Relics) — Chia theo độ dễ lập trình

Sau mỗi đợt quái, hiện 3 thẻ ngẫu nhiên để chọn 1 (có nút **Đổi thẻ** tốn 50 Xu, tăng thêm 25 Xu mỗi lần đổi trong cùng đợt).

### Nhóm 1: Đổi chỉ số vật lý & chiến đấu (Siêu dễ code — ưu tiên làm trước)
1. **Lớp Đệm Lò Xo** *(Thường)*: Tăng 25% lực nảy khi chạm tường và lốp xe.
2. **Găng Tay Đẩy** *(Thường)*: Tăng 35% lực đẩy lùi khi tông quái.
3. **Hồi Lượt Nhanh** *(Thường)*: Giảm 15% thời gian hồi lượt bắn *(hoặc +15% sát thương nếu chơi theo lượt)*.
4. **Bình Máu Dự Phòng** *(Thường)*: Hồi 20% máu cả đội sau mỗi đợt.
5. **Đánh Lén** *(Hiếm)*: Tăng 60% sát thương khi đánh trúng sau lưng quái.
6. **Thân Nhẹ** *(Hiếm)*: Giảm 25% ma sát khi bay, tăng 40% sát thương va chạm.
7. **Thân Nặng** *(Hiếm)*: Tăng 40% trọng lượng, giảm 20% sát thương phải nhận.
8. **Chí Mạng Chuỗi** *(Hiếm)*: Đạt Chuỗi x3 trở lên tăng 100% tỉ lệ chí mạng cho phần còn lại của cú bắn.

### Nhóm 2: Sự kiện va chạm `on_wall` / `on_ally` / `on_kill` (Dễ code — tạo cảm giác "phá game")
9. **Lốp Tăng Tốc** *(Hiếm)*: Mỗi lần nảy tường tăng +50% tốc độ và +20% sát thương (cộng dồn tối đa 3 lần).
10. **Giáp Chuỗi** *(Hiếm)*: Đạt Chuỗi x3 tạo lớp giáp chặn 15 sát thương cho cả đội.
11. **Mảnh Băng Vỡ** *(Hiếm)*: Quái bị hạ khi đang đóng băng nổ ra sát thương lan diện nhỏ.
12. **Quá Tải Liên Hoàn** *(Cực hiếm)*: Hạ từ 3 quái trở lên trong 1 cú bắn sẽ hồi ngay 1 lượt bắn.
13. **Hồi Máu Va Chạm** *(Thường)*: Mỗi lần kích hoạt kỹ năng va chạm đồng đội hồi 4 máu cho cả hai.
14. **Nảy Tường Nổ Lan** *(Hiếm)*: Mỗi lần nảy tường gây sóng sát thương nhỏ quanh điểm chạm tường.
15. **Bi Khổng Lồ** *(Cực hiếm)*: Cú bắn đầu tiên mỗi đợt làm nhân vật to gấp 1.8 lần và phá giáp khiên.
16. **Sét Dây Chuyền** *(Cực hiếm)*: Sau mỗi lần nảy tường, giật sét vào 2 quái gần nhất.

### Nhóm 3: Vật thể phụ & Cơ chế đặc biệt (Làm thêm khi cốt lõi đã chạy ngon)
17. **Dây Thun Nối** *(Thường)*: Vẽ đường thẳng nối 2 đồng đội vừa tông nhau trong 3 giây; quái chạm đường thẳng nhận sát thương và bị đẩy lùi.
18. **Tường Nam Châm** *(Thường)*: Sau lần nảy tường đầu tiên, tự bẻ hướng 15° về phía đồng đội gần nhất.
19. **Vệt Dầu Trượt** *(Hiếm)*: Nhân vật đầu tiên bắn trong đợt để lại 2 vũng dầu tăng tốc.
20. **Bản Sao Bóng Mờ** *(Cực hiếm)*: Khi đạt Chuỗi x3, bắn thêm 1 bóng mờ bay theo góc đối xứng.
21. **Tường Xuyên Thấu** *(Cực hiếm)*: Lần chạm tường trái/phải đầu tiên mỗi cú bắn sẽ dịch chuyển sang tường đối diện.
22. **Hố Hút Trọng Lực** *(Cực hiếm)*: Điểm va chạm đồng đội đầu tiên mỗi đợt hút toàn bộ quái gần đó lại trong 1 giây.
23. **Tiền Rơi Gấp Đôi** *(Thường)*: Quái rơi thêm 50% Xu, đổi thẻ giảm 50% giá.
24. **Bảo Hiểm Mạng** *(Cực hiếm)*: Một lần duy nhất trong lượt chơi, khi cả đội hết máu sẽ hồi lại 40% máu và đẩy văng toàn bộ quái.

## 8. Cấu trúc 1 lượt chơi (Run) & Công thức cân bằng

- **Độ dài 1 lượt chơi chuẩn:** 3 Sân đấu × 5 Đợt (4 đợt quái + 1 đợt Trùm) = **15 đợt**, chơi trọn vẹn khoảng **12–15 phút**.
- **Tỉ lệ ra thẻ nâng cấp:**
  - Sân 1: 70% Thường / 25% Hiếm / 5% Cực hiếm.
  - Sân 2: 50% Thường / 35% Hiếm / 15% Cực hiếm.
  - Sân 3: 30% Thường / 45% Hiếm / 25% Cực hiếm.
- **Công thức tăng độ khó theo đợt:**
  - Máu quái: `BaseHP × (1 + 0.15 × (Sân - 1) + 0.08 × (Đợt - 1))`
  - Số lượng quái mỗi đợt: Bắt đầu 4 con ở Đợt 1-1, tăng dần lên tối đa 10–12 con ở Sân 3 (giới hạn tối đa 14 con trên sân cùng lúc để không bị loạn màn hình).
- **Kinh tế trong lượt chơi:** Mỗi quái rơi 5–10 Xu; Trùm rơi 80 Xu. Cuối mỗi sân đấu có **1 Trạm Nghỉ** cho chọn 1 trong 3: *Hồi 50% máu đội*, *Mua 1 thẻ Hiếm bằng Xu*, hoặc *Nâng cấp +20% sát thương cho 1 nhân vật*.

## 9. Hệ thống chơi lâu dài & Endgame (100% Offline vẫn chơi hàng chục giờ)

Để không phụ thuộc vào backend/server phức tạp, toàn bộ Endgame hoạt động cục bộ nhưng vẫn cực cuốn:

1. **Cấp khó 1 → 10 (Chaos Tiers):** Sau khi thắng lần đầu, mở khóa bảng chọn độ khó cộng dồn:
   - Cấp 1: Quái tăng 20% máu.
   - Cấp 2: Xuất hiện thêm 1 quái đặc biệt mỗi đợt.
   - Cấp 3: Giảm 10% lượng máu hồi sau mỗi đợt.
   - Cấp 4: Trùm có thêm đòn gọi quái.
   - Cấp 5 → 10: Kết hợp tăng tốc quái, giảm số lần đổi thẻ, và thêm bẫy mặt sàn.
2. **Thử thách ngày (Offline Deterministic Seed):** Dùng ngày hiện tại (`YYYYMMDD`) làm hạt giống random (`PRNG`) để chọn cố định 1 đội hình 3 người + 1 sân đấu + thứ tự đợt quái giống hệt nhau trên mọi máy. Lưu kỷ lục cá nhân (điểm cao nhất, ít cú bắn nhất).
3. **Chế độ Vô tận (Endless):** Sau khi hạ Trùm 3, hiện nút *Đi tiếp Vô tận* — các sân đấu xoay vòng lại với chỉ số quái tăng +25% mỗi vòng, cho phép người chơi thử build "phá game" đến giới hạn.
4. **Chơi 2 người chung máy (Pass & Play):** Nếu chọn chế độ 2 người, đội hình mở rộng thành 4 nhân vật (Người 1 cầm 2 nhân vật viền Xanh, Người 2 cầm 2 nhân vật viền Cam), luân phiên nhau bắn chuyền bi trên cùng 1 màn hình.
5. **Hệ thống Sưu tầm & Thành tích (Lưu JSON / `localStorage`):**
   - Dùng Xu tích lũy sau mỗi lượt chơi để quay **Máy quay đồ** lấy 20 món ngoại hình đơn giản (mũ len, kính râm, vương miện, vệt sáng cầu vồng, vệt lửa, hiệu ứng sao nổ).
   - 15 mốc Thành tích gắn trực tiếp với phần thưởng mở khóa nhân vật và khung huy hiệu.

## 10. Âm thanh & Hiệu ứng dự phòng (Procedural Audio — 0MB dung lượng)

Nếu chưa có bộ âm thanh thu âm sẵn, có thể tạo toàn bộ âm thanh bằng code (Web Audio API / AudioStreamGenerator) với 5 âm cơ bản:
- **Kéo dây ngắm:** Tiếng căng dây tần số thấp tăng dần theo độ dài lực kéo.
- **Thả bắn:** Tiếng "vút" (lọc thông dải noise quét từ trầm lên cao trong 120ms).
- **Nảy tường / Lốp xe:** Tiếng trống/cao su trầm "bộp" (sóng sine hạ pitch nhanh từ 180Hz xuống 60Hz).
- **Tông đồng đội (Chuỗi):** Nốt chuông sáng theo **thang âm ngũ cung** (`C5 → D5 → E5 → G5 → A5 → C6`), mỗi lần nối thêm chuỗi tăng 1 bậc nốt — tạo cảm giác cực đã tai mà không cần file MP3.
- **Đóng băng / Vỡ băng:** Tiếng chói tần số cao ngắn (2000Hz–4000Hz) pha tiếng ồn trắng cực ngắn 60ms.

## 11. Lộ trình làm game an toàn theo từng mốc (Không bao giờ đứt gánh)

- **Mốc 1 — Lõi chơi được (Core Loop):** 1 sân hình chữ nhật + 3 nhân vật khối tròn + kéo-bắn + vật lý nảy tường + tông đồng đội nổ hiệu ứng + 3 loại quái cơ bản. *(Chơi thử thấy vui ở mốc này mới đi tiếp).*
- **Mốc 2 — Đủ 1 lượt chơi hoàn chỉnh:** Thêm 12 thẻ nâng cấp Nhóm 1 & 2, 1 Trùm (Vua Bình Xịt), HUD gọn, màn hình Thắng/Thua và nút Chơi lại.
- **Mốc 3 — Đủ chiều sâu 3 sân:** Mở rộng 3 sân đấu (Sân Thượng, Hẻm Chảo Nóng, Quảng Trường Băng), đủ 6 quái, 3 Trùm, 24 thẻ nâng cấp và 4 nhân vật mở khóa.
- **Mốc 4 — Chơi lâu dài & Đánh bóng:** Thêm Cấp khó 1–10, Thử thách ngày (seed ngày), Chế độ Vô tận, Máy quay đồ ngoại hình, âm thanh hoàn chỉnh và tinh chỉnh cảm giác tay (Hit-Stop, rung màn hình, hạt hiệu ứng).
