# Hướng Dẫn 3D Models, Chất Liệu, Biểu Cảm, Thẻ Bài & Tối Ưu Mobile 60fps

> **QUY TẮC SỐ 1**: 6 ảnh trong thư mục `images/` là **BẢN VẼ THAM KHẢO (Visual Reference)** để dựng hình procedural trong Three.js và CSS/HTML. **TUYỆT ĐỐI KHÔNG dán trực tiếp file PNG/JPG làm sprite hay dán đè lên thân nhân vật 3D.**

---

## 1. Dựng Hình Nhân Vật 3D (Sửa Lỗi Low-Effort & Lỗi Tai Xuyên Mũ)
Xem `images/01_turnaround_capy_shiba_axolotl.jpg`, `images/02_turnaround_meo_ech_raica.jpg`, và `images/03_accessories_prop_sheet.jpg`.

### Những điểm bắt buộc phải nâng cấp so với v1.0:
1. **Không để nhân vật là 1 quả cầu trơn đơn điệu**:
   - Thân hơi bầu (capsule/ellipsoid nhẹ `scale(1.0, 0.92, 0.96)`), có **bụng/ngực đổi màu nhẹ**, **chân ngắn tròn** nhô ở đáy, **đuôi rõ ràng ở mặt sau** (Shiba đuôi cuộn, Axolotl đuôi vây, Mèo Đen đuôi cong, Rái Cá đuôi dài thuôn, Ếch Xanh có chấm lưng + đùi sau nhỏ).
   - Mõm nổi khối nhẹ (`Box/Sphere` bo mềm) thay vì vẽ phẳng hết lên mặt cầu.
2. **SỬA DỨT ĐIỂM LỖI TAI XUYÊN MŨ (Rất quan trọng)**:
   - **Shiba (mũ bảo hiểm xanh)**: Khoét hoặc dựng **2 hốc/khe tai tròn rõ ràng** (hoặc dựng 2 vành viền khe tai `TorusGeometry` đen/xám ôm khít chân tai trên vỏ mũ) sao cho đôi tai tam giác nhô ra từ khe mũ một cách tự nhiên — KHÔNG để khối tai đâm xuyên bừa qua vỏ mũ đặc.
   - **Capy (mũ len đỏ cam)**: Đội gọn phần chóp trên đỉnh đầu (giữa 2 tai), vành mũ nằm **phía trên** vị trí gắn tai; 2 tai nhỏ tròn gắn sạch 2 bên thái dương phía dưới vành mũ, không cắt nhau.
   - **Phụ kiện đồng bộ tỷ lệ**: Mọi phụ kiện (`03_accessories_prop_sheet.jpg`) phải bo tròn dày dặn đúng tỷ lệ đồ chơi vinyl (không mỏng dẹt như giấy), có viền highlight nhẹ.

---

## 2. Chất Liệu Bề Mặt Procedural (Không Để Nhựa Trơn Phẳng)
Xem `images/04_pbr_material_swatches.jpg`. Tạo một module nhỏ (ví dụ `src/render/proceduralTextures.ts`) sinh sẵn các `CanvasTexture` cỡ nhỏ (`128×128` hoặc `256×256`) lúc khởi động và cache lại dùng chung:

| Chất liệu | Ứng dụng | Công thức CanvasTexture / Material nhanh nhẹ |
|---|---|---|
| **Vinyl lông mịn (Satin Fur-Grain)** | Thân Capy, Shiba, Mèo Đen, Rái Cá | Nền màu chủ đạo + 400–600 nét micro-noise mềm cùng tông (±6% sáng tối) làm `map` & `bumpMap` (`bumpScale: 0.012`), `roughness: 0.62`, `metalness: 0.04`. |
| **Len đan (Knit Wool)** | Mũ len Capy, khăn choàng | Sọc gân dọc lặp đều + chấm đan chữ V nhẹ làm `bumpMap` (`bumpScale: 0.03`), `roughness: 0.92`. |
| **Kim loại phay (Brushed Metal)** | Golem Nắp Thùng, Vua Chảo, phụ kiện | Vệt xước ngang mảnh làm `roughnessMap`, `metalness: 0.65`, `roughness: 0.35`. |
| **Sứ bóng / Da ẩm (Glazed Ceramic)** | Axolotl, Ếch Xanh, kính bảo hộ | Gradient sáng đỉnh đầu nhẹ, `roughness: 0.25`, `metalness: 0.05` (dùng `MeshStandardMaterial`, tránh `MeshPhysicalMaterial` clearcoat nặng trên mobile). |
| **Cao su gai lốp (Tyre Tread)** | Lốp xe bumper quanh sân | Rãnh gai chéo xám đậm/đen làm `bumpMap`, `roughness: 0.85`. |
| **Bê tông sân thượng (Concrete)** | Mặt sân & bó vỉa | Hạt cát lấm tấm + vết nứt mờ nhẹ, `roughness: 0.9`. |

---

## 3. Biểu Cảm Khuôn Mặt Canvas 2D (6 Trạng Thái — Có Mặt Cười Khi Kéo!)
Xem `images/05_face_expressions_2d.jpg`.
- Vẽ khuôn mặt lên 1 `CanvasTexture` (`128×128`) gắn lên decal/mặt trước nhân vật (đổi nhanh chỉ bằng vẽ lại canvas khi trạng thái đổi — không tốn draw call).
- **6 trạng thái bắt buộc**:
  1. `idle` — Thư giãn, mắt tròn có đốm sáng, thỉnh thoảng chớp mắt.
  2. `aiming` (**Khi người chơi kéo dây nhắm bắn**) — **Cười hớn hở / hào hứng (`^▽^`)**, mắt cong cười tươi, má ửng hồng rõ, miệng mở cười vui!
  3. `flying` — Hăng máu / quyết tâm (`>ᗜ<` hoặc lông mày chau nhẹ khi bay tốc độ cao).
  4. `hit` — Choáng váng / xụ mặt khi bị trúng đòn hoặc đụng mạnh.
  5. `victory` — Mắt lấp lánh sao / cười lớn khi qua đợt.
  6. `overdraft` *(tùy chọn cộng thêm)* — Cười gằn / quyết tử khi đang kéo bắn bằng Đánh Đổi Máu.

---

## 4. Thiết Kế Lại Thẻ Bài Nâng Cấp (Relic Draft UI)
Xem `images/06_relic_cards_ui_tiers.jpg`.
- Bỏ giao diện thẻ phẳng/tối thô ở v1.0. Chuyển sang phong cách **thẻ sưu tầm nhám cao cấp (Tactile Matte Collector Card)**:
  - **Common**: Nền giấy kem ấm `#F5F1E8`, viền xám đá đậm `2px`, bóng đổ mềm gọn.
  - **Rare**: Nền xanh dương trầm `#1E3A5F` → `#162B47`, viền xanh cyan ánh kim nhẹ, badge góc trên.
  - **Epic / Tiến Hoá**: Nền tím than sâu `#2A1940` → `#1A0F2E`, viền vàng đồng `#E5B85B`, ánh sáng góc tinh tế (không dùng gradient cầu vồng AI slop).
- Cấu trúc rõ ràng trên mỗi thẻ: **Badge độ hiếm + số tầng stack (`×2`)** ở trên → **Icon vector SVG sắc nét** ở giữa → **Tên thẻ lớn rõ** → **1–2 dòng hiệu ứng ngắn, bôi đậm con số** → (nếu có) tag nhỏ `Cộng hưởng: ...` ở đáy.

---

## 5. Checklist Tối Ưu 60fps Cho Điện Thoại (Mobile Performance)
Hiện bản v1.0 bị giật/lag nặng trên điện thoại. Áp dụng các thay đổi sau và gắn vào preset đồ hoạ (`Thấp` / `Trung bình` / `Cao`, mặc định trên mobile là `Trung bình` hoặc tự hạ nếu FPS < 45):

1. **Bóng đổ (Shadow — nguyên nhân lag số 1)**:
   - Mobile (`Thấp` & `Trung bình`): **Tắt `renderer.shadowMap.enabled`**, dùng **Blob Shadow** (1 `CircleGeometry` đơn giản texture radial gradient đen mờ đặt ở `y = 0.02` dưới chân mỗi nhân vật/quái/boss). Nhẹ hơn 10× mà nhìn vẫn rất nổi khối!
   - Desktop / `Cao`: Dùng `shadowMap` kích thước `1024×1024` (không dùng `2048×2048` PCFSoft quá nặng).
2. **Độ phân giải (DPR Cap)**:
   - Mobile: `Math.min(window.devicePixelRatio, 1.25)` (mức Thấp: `1.0`).
   - Desktop: `Math.min(window.devicePixelRatio, 1.75)`.
3. **Giảm lưới đa giác (Geometry Segments)**:
   - Thân nhân vật/quái: `16×12` segments trên mobile (`20×16` desktop) thay vì `28×22`.
   - Chia sẻ chung geometry & material giữa các quái cùng loại.
4. **Object Pooling + `InstancedMesh`**:
   - Toàn bộ hạt nổ (particles), chấm đường ngắm, vệt bay, mảnh vụn dùng `InstancedMesh` khởi tạo 1 lần duy nhất — **tuyệt đối không `new THREE.Mesh()` hay `dispose()` trong vòng lặp combat** để tránh GC stutter.
5. **Ánh sáng & Environment**:
   - Bỏ `PMREMGenerator` / environment map nặng trên preset Thấp & Trung bình; dùng `HemisphereLight` + 1 `DirectionalLight` đã đủ sáng đẹp đúng chất đồ chơi vinyl.
6. **DOM & UI**:
   - Chỉ mount màn hình hiện tại (sửa QA-8), tránh `backdrop-filter: blur()` trên quá nhiều phần tử HUD động cùng lúc trên Android.
