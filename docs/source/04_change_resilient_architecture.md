# QUY TẮC KIẾN TRÚC CHỐNG LỖI KHI ĐỔI Ý (CHANGE-RESILIENT DESIGN)

Trong quá trình làm game, người dùng sẽ thường xuyên thay đổi ý tưởng (đổi tên nhân vật, sửa chiêu, thêm/bớt thẻ nâng cấp, đổi nhịp chơi từ thời gian thực sang theo lượt, hoặc hạ từ 3D xuống 2.5D/2D). Kiến trúc game cần tuân theo 5 nguyên tắc sau để **mọi thay đổi đều an toàn và không làm vỡ hệ thống**:

1. **Tách hoàn toàn Dữ liệu khỏi Code (Data-Driven):**
   - Toàn bộ thông số nhân vật, quái, Trùm, thẻ nâng cấp, sân đấu và văn bản tiếng Việt phải nằm trong file dữ liệu tách biệt (`data/heroes.json`, `data/relics.json`, `data/enemies.json`, `data/biomes.json`, `locales/vi.json`).
   - Không hard-code tên, chỉ số hoặc câu chữ tiếng Việt rải rác trong file logic chiến đấu.
2. **Tách Lõi Vật lý 2D khỏi Lớp Hiển thị (Decoupled Simulation & View):**
   - Lõi mô phỏng (vị trí `x, y`, vận tốc `vx, vy`, bán kính `r`, va chạm, kỹ năng) chạy độc lập trên mặt phẳng 2D.
   - Lớp hiển thị (3D Mesh hoặc 2D Sprite) chỉ đọc trạng thái từ lõi để vẽ. Nhờ vậy, nếu cần chuyển từ 3D xuống 2.5D/2D hoặc thay model nhân vật, toàn bộ gameplay vẫn chạy nguyên vẹn không lỗi.
3. **Hệ thống Sự kiện cho Thẻ nâng cấp (Event-Driven Relics):**
   - Thay vì viết `if/else` chằng chịt cho từng thẻ trong hàm va chạm, dùng các hook chuẩn: `onLaunch`, `onWallBounce`, `onAllyBump`, `onEnemyHit`, `onEnemyKill`, `onWaveStart`, `onWaveEnd`.
   - Thêm, sửa hoặc xóa bất kỳ thẻ nâng cấp nào chỉ cần chỉnh trong registry/JSON mà không đụng vào vòng lặp lõi.
4. **Cờ cấu hình linh hoạt (Feature Flags):**
   - Tách các quyết định dễ thay đổi thành cấu hình rõ ràng (ví dụ: `combatMode: "slowmo_realtime" | "fast_turn"`, `renderTier: "3d" | "lite_3d" | "2d"`, `audioMode: "procedural" | "assets"`).
5. **Tài liệu là tham khảo sống, không phải luật cứng:**
   - Khi người dùng yêu cầu một thay đổi khác với GDD ban đầu, ưu tiên yêu cầu mới nhất của người dùng và cập nhật file dữ liệu/cấu hình tương ứng một cách sạch sẽ, không ép giữ lại logic cũ gây xung đột.
