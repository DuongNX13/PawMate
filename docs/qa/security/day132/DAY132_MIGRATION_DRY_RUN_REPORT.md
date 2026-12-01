# Day 132 — diễn tập chuyển ảnh chat sang vùng riêng tư

Ngày kiểm tra: 2026-09-24. Phạm vi: fixture filesystem tổng hợp, không có dữ liệu người dùng hoặc thao tác cloud.

## Kết quả local

Run `run-20260923-084447993Z-migration` đạt 9/9 điều kiện trong `migration-dry-run.json`; bốn test của runner đạt, bao gồm hai tình huống lỗi copy/reference và một controlled mutation làm hỏng oracle byte/hash. Đây là **PASS của diễn tập local**, không phải PASS của Day 132.

Fixture có một object chat đang được tham chiếu (56 byte, SHA-256 `6c5e7631e8129f93ec040cbb097ee85e430cc2b8c739ff7fb3c598e76b623b0a`) và một object chat mồ côi (48 byte, SHA-256 `9c4800d9d7c41e27f2b94c9b10deb709d57fbd7339c58571a03f39a4debdb75a`). Object có tham chiếu được copy sang key riêng tư gắn `threadId` + `mediaId`, kiểm tra byte/hash rồi thay reference. Cả path public cũ và orphan đều không còn đọc được trong fixture. Public pet và Rescue vẫn giữ nguyên.

Rollback chỉ phục hồi từ quarantine vào **private key** và không khôi phục public URL. Ticket upload đang chờ được đánh dấu hết hạn trước cutover. Khi kiểm tra lỗi copy hoặc cập nhật reference, runner không được tuyên bố PASS.

## Phần chưa được chứng minh

- Filesystem fixture không chứng minh policy của Supabase Storage, anonymous direct object GET, bucket listing, CDN hoặc cache trung gian.
- Chưa có inventory trên một Supabase/Storage disposable được chỉ định; không có real database transaction hay migration dữ liệu thật.
- Một signed upload ticket đã cấp ngoài đời cần hết hạn hoặc có cơ chế thu hồi được chứng minh trước khi cutover.
- Byte đã tải hoặc cache bên ngoài trước cutover không thể thu hồi; nếu inventory thực phát hiện public exposure, cần owner quyết định containment riêng.

Vì vậy D132-V01 và D132-V04 vẫn thiếu phần staging Storage. Không xóa object thật, đổi bucket policy live hoặc mở Day 133 dựa vào báo cáo này.

Evidence: `output-evidence/security/day-132/run-20260923-084447993Z-migration/migration-dry-run.json` (2.272 byte; SHA-256 `fa4189455de8dc0996b17f023b63aba03ce3f1aa1c295d3fb930de95e49ce72c`).
