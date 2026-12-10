# Spec Chế Độ "Hỗn Loạn", Cơ Chế Lượt Bắn & Cân Bằng Combat v2.0

---

## 1. Chế Độ Mới: `Hỗn Loạn` (Thay Thế Hoàn Toàn "Thử Thách Ngày")

### Ý tưởng cốt lõi (Tại sao gây nghiện?)
Thay vì mấy chế độ nhạt kiểu "map to hơn" hay "nhiệm vụ hàng ngày", `Hỗn Loạn` khai thác đúng cảm giác phê nhất của dòng game roguelike (Vampire Survivors / Balatro / Peglin): **cộng dồn sức mạnh không giới hạn để tạo ra phản ứng dây chuyền quét sạch màn hình**, đối đầu với đàn quái dày đặc hơn.

### Luật chơi cụ thể của `Hỗn Loạn`
- **Thẻ cộng dồn vô hạn (`maxStacks: 99`)**: Người chơi có thể chọn trùng cùng một thẻ nhiều lần (ví dụ `Sét ×4`, `Lò Xo ×3`, `Bộc Phá ×3`). Mỗi tầng cộng thẳng chỉ số rõ ràng trên badge thẻ (`×2`, `×3`, ...).
- **Mở khoá Tiến Hoá Cộng Hưởng (Synergy Evolutions)**: Khi người chơi sở hữu đủ cặp thẻ trong bảng 6 Tiến Hoá (xem `01_NAMING_AND_COPY_V2.md`), lá Tiến Hoá đó có tỉ lệ xuất hiện cao ở đợt chọn thẻ tiếp theo với khung vàng-tím đặc biệt.
- **Đàn quái đông hơn (1.5× – 2.0×)**:
  - Đợt thường tăng số lượng quái lên 1.5× (Biome 1) → 1.8× (Biome 2) → 2.0× (Biome 3), spawn thành 2 nhịp gọn để sân không bị kẹt cứng.
  - Quái có thêm 15% tỉ lệ là **Quái Tinh Anh** (to hơn 20%, viền vàng, +60% HP, rơi gấp đôi Xu + 1 viên hồi +1 lượt bắn khi chết).
- **Lựa chọn thẻ hào phóng hơn**:
  - Mỗi lần chọn thẻ hiện **4 lá** (thay vì 3) và có sẵn **1 lượt Đổi Bài miễn phí**.
  - Giá Cửa Hàng giảm 15% so với Chơi Thường.
  - Mỗi đợt được tặng thêm **+2 lượt bắn** vào ngân sách gốc so với Chơi Thường để tha hồ kích combo.

---

## 2. Cơ Chế Lượt Bắn Có Giới Hạn + Đánh Đổi Máu (Hướng A — Cân Bằng Hào Phóng)

Mục tiêu: **Chống spam bắn bừa**, tạo chiều sâu chiến thuật, nhưng **không gây ức chế** — người chơi ngắm tốt sẽ dư lượt, nhận thưởng Xu và cảm thấy mình chơi hay.

### Ngân sách lượt bắn (Shot Budget)
| Loại đợt | Chơi Thường | Chế độ Hỗn Loạn |
|---|---|---|
| Đợt 1–2 (Mở màn) | **9 lượt** | **11 lượt** |
| Đợt 3–4 (Giữa màn) | **10 – 11 lượt** | **12 – 13 lượt** |
| Đợt 5 (Boss) | **18 lượt** (Biome 1) / **20** (Biome 2) / **22** (Biome 3) | **20 / 22 / 24 lượt** |

### Cơ chế Hoàn Lượt (+1 Lượt — Tối đa +2 lượt/cú bắn)
Khuyến khích ngắm góc thông minh thay vì bắn đại:
1. **Chuỗi va chạm `×3+`** trong 1 phát bắn → `+1 lượt` (hiện chữ nổi `+1 LƯỢT` màu xanh ngọc).
2. **Ngắt chiêu (Interrupt)** quái/Boss đang tụ lực → `+1 lượt`.
3. **Hạ từ 2 quái trở lên** trong 1 phát bắn → `+1 lượt`.

### Thưởng Par (Khi qua đợt còn dư lượt)
- Mỗi lượt còn dư cuối đợt thưởng ngay **`+15 Xu`** (đợt thường) hoặc **`+20 Xu`** (đợt Boss), có hiệu ứng đếm xu nhanh 0.6s.

### Đánh Đổi Máu (Blood Overdraft — Khi lượt về `0`)
- Không thua ngay khi hết lượt! Người chơi vẫn kéo bắn được bình thường, nhưng mỗi phát bắn quá hạn sẽ **trừ trực tiếp máu thật của đội (bỏ qua Khiên)**:
  - Phát quá hạn 1: **-12% Max HP**
  - Phát quá hạn 2: **-16% Max HP**
  - Phát quá hạn 3 trở đi: **-20% Max HP**
- **Phản hồi thị giác rõ ràng**:
  - Bộ đếm lượt chuyển đỏ nhấp nháy `0 (ĐỔI MÁU)`.
  - Dây kéo & mũi tên ngắm đổi sang màu đỏ thẫm, hiện tag nhỏ ngay cạnh nhân vật `-XX HP` để người chơi biết chắc mình đang đánh đổi máu.
  - Nếu máu đội ≤ lượng máu cần trừ, phát bắn cuối cùng để lại `1 HP` (cho cơ hội "lật kèo" 1 phát sinh tử; nếu phát sau đó vẫn quá hạn khi đang `1 HP` thì thua).

---

## 3. Tăng Máu Quái & Boss + Hiện Thanh Máu Quái Thường

### Quy tắc hiển thị thanh máu quái
- **Mọi quái thường đều có thanh máu mini** (cao `4px`, rộng `32px`, bo góc, nền tối 60%, thanh đỏ/cam) lơ lửng ngay trên đầu.
- Để giữ màn hình thoáng: thanh máu hiện rõ khi quái `< 100% HP` hoặc khi đường ngắm đi qua quái; Quái Tinh Anh luôn hiện thanh máu.

### Bảng Máu Đề Xuất v2.0 (Tăng ×1.6–1.8 Quái Thường, ×3.0–3.5 Boss)
| Kẻ địch | HP v1.0 (ước lượng) | HP v2.0 Đề Xuất | Hành vi cần tinh chỉnh |
|---|---|---|---|
| **Bình Sơn** | ~65–80 | **125** | Chủ động tiến lại/tụ lao sau 3.5s ở Wave 1 (sửa lỗi QA-1) |
| **Bùn Nhựa** | ~85–100 | **155** | Để lại vũng làm chậm ngắn |
| **Pháo Chạy** | ~55–70 | **105** | Né góc hẹp tốt hơn, báo hiệu tụ nổ rõ 1.2s |
| **Chai Tương Ớt** | ~75–90 | **135** | Phun vệt lửa theo hướng cố định, dễ ngắt chiêu |
| **Bánh Bao** | ~110–130 | **200** | Đẩy lùi khi bị đánh, nổ hơi khi tụ xong |
| **Golem Nắp Thùng** | ~160–190 | **310** | Có giáp mặt trước, khuyến khích bắn nảy sau lưng hoặc dùng Shiba phá giáp |
| **Boss 1: Vua Bình Xịt** | ~550–650 | **1,900** | 2 pha (50% HP đổi nhịp phun + gọi 2 Bình Sơn) |
| **Boss 2: Vua Chảo** | ~750–850 | **2,600** | 2 pha (đập chảo tạo sóng lửa + bắn dầu trượt) |
| **Boss 3: Quái Vật Lông Tuyết** | ~950–1,100 | **3,400** | 2 pha (lăn cầu tuyết + dựng trụ băng cản đường) |

*(Ghi chú: Scale nhẹ +8% HP mỗi đợt trong cùng Biome, riêng Hỗn Loạn không nhân thêm HP quái thường vì số lượng quái đã đông gấp 1.5–2×).*

---

## 4. Làm Rõ Bản Sắc 6 Nhân Vật Khởi Đầu (Khác Biệt Rõ, Không Con Nào Quá OP)

Mỗi nhân vật có **cơ chế riêng** khi Bắn (Launch) và khi Đụng Đồng Đội (Bump), đi kèm điểm yếu rõ ràng để khuyến khích phối hợp đội hình 3 người:

| Nhân vật | HP | Khối lượng / Tốc độ | Kỹ năng Bắn (Launch) | Kỹ năng Đụng Đồng Đội (Bump) | Điểm đánh đổi (Cân bằng) |
|---|---|---|---|---|---|
| **Capy** | 135 | Nặng / Trung bình | **Bọc Thép**: Tạo `25 Khiên` khi bắn ra; đụng quái đầu tiên làm choáng `0.8s`. | **Đệm Hơi**: Đồng đội được đụng bật nảy thêm +30% lực và nhận `15 Khiên`. | Tốc độ chậm, quãng đường lăn ngắn nhất. |
| **Shiba** | 115 | Nặng vừa / Nhanh | **Húc Phá Giáp**: Xuyên giáp mặt trước (như Golem Nắp Thùng), tăng `+45%` lực đẩy quái va vào tường. | **Tiếp Đà**: Đẩy đồng đội lao thẳng về phía quái gần nhất trong góc 45°. | Ít nảy phụ (ma sát cao hơn), khó đánh nhiều mục tiêu lẻ. |
| **Axolotl** | 105 | Nhẹ / Trung bình | **Bong Bóng Hồi Phục**: Cú bắn đạt chuỗi `×3+` hồi `5% Max HP` đội (tối đa 1 lần/phát). | **Tưới Mát**: Hồi `18 HP` cho đội và xoá hiệu ứng thiêu đốt/chậm. | Sát thương va chạm trực tiếp thấp hơn mặt bằng chung (-15%). |
| **Mèo Đen** | 90 | Rất nhẹ / Rất nhanh | **Lướt Bóng**: 0.35s đầu bay **xuyên qua quái thường** (vẫn gây sát thương & +25% chí mạng) để chọc thẳng hàng sau. | **Đổi Nhịp**: Tăng tốc đồng đội +40% và cộng `+1` vào bộ đếm chuỗi va chạm ngay lập tức. | Máu giấy nhất đội, lực đẩy lùi quái rất yếu. |
| **Ếch Xanh** | 105 | Nhẹ / Nảy cực mạnh | **Bật Nhảy Lò Xo**: Mỗi lần nảy tường hoặc lốp xe hồi lại tốc độ và tăng `+12%` sát thương cộng dồn (tối đa 5 lần). | **Kéo Lưới**: Lưỡi ếch giật 1 quái gần nhất kéo về hướng đồng đội để dễ đánh trúng. | Sát thương phát chạm đầu tiên yếu (-20%), buộc phải biết bắn nảy tường mới mạnh. |
| **Rái Cá** | 100 | Trung bình / Nhanh | **Vòng Sét**: Cứ mỗi `2` lần va chạm bất kỳ (quái/lốp/tường) phóng 1 tia `Sét` giật quái gần nhất (`32` sát thương). | **Truyền Điện**: Nối 1 dây sét giữa Rái Cá và đồng đội trong 0.6s, đốt mọi quái cắt ngang. | Sát thương đơn mục tiêu lên Boss yếu nếu không có lốp/đồng đội kích sét. |

*(2 nhân vật mở khoá: **Bọ Cánh Cứng** — thiên về giáp phản đòn & đâm xuyên đường thẳng; **Gấu Trúc Đỏ** — thả 2 quả bom mini dọc đường bay nổ sau 0.6s).*
