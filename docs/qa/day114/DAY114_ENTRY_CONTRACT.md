# Day114 — Core contextual states implementation

Scope giữ nguyên roadmap Stage F: ST-01..ST-14 trên owning screen, không làm ST-15..24/UX-25..28 hoặc Day115. Entry: Day113/P2A PASS với publication hash được kiểm tra trực tiếp. D137 history không sửa.

Giữ navigation, 5 anchor, deep-teal/ivory tokens, native Flutter controls, API/router/flags/backend và privacy semantics. Không generate ảnh hoặc sửa Figma vì asset hiện hành đủ dùng. Dùng state/skeleton/button có sẵn; state phải do request/user action thật kích hoạt, không thêm standalone showcase thay owner screen.

Thực thi: khóa baseline/SRS v1.2; map code/test vào14 ID; thêm focused regression trước correction; sửa recovery/semantics/layout cần thiết; golden contextual390×844; test small320×568/text2/IME bằng Flutter; module/full analyze/test/coverage/build. Phân biệt fake API/widget/render proof với Android/iOS/TalkBack thật.

ST-01/02/03 map Onboarding trong State Coverage nhưng source P1-01 là form local/SharedPreferences, không có request mạng. Không tự thêm connectivity/block local form: kiểm thử local restore/save failure + loading/draft; network rows ghi applicability exception rõ thay vì giả trigger. Production Rescue false/false giữ nguyên; test target-enabled bằng provider override, không bật flag hoặc gọi cloud.

PASS:14 ID có owner/trigger/recovery/test và screenshot; các owner hiện hành còn thiếu không được phủ bằng template hoặc test tên suông; sửa có RED/GREEN; P0/P1 mới=0; không dead CTA/data loss; source delta allowlisted; historical gates nguyên vẹn. Nếu coverage/visual/owner còn thiếu: PARTIAL/BLOCKED, không Day115.

Envelope:0 model/image/API đánh giá,0 cloud writes, không đổi toolchain; một correction có bằng chứng cho mỗi lỗi harness. Preserve first failures. Node/Flutter/Jest runners hiện có; không cài dependency hoặc đổi driver. Parallel discovery cùng model, read-only, không được gọi là independent review.
