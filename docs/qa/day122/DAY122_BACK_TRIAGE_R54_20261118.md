# Day 122 — Viết đánh giá cũng có lỗi Quay lại P1

**Day 122: BLOCKED. Day 123: NOT_STARTED.** R54 đóng hai proof Back từng NOT_RUN ở R53. Android chặn thao tác chạm vào tâm nút trong màn Viết đánh giá (`P1-11`) ở cả hai viewport. Kết hợp R53, lỗi `D122-VIS-001` ảnh hưởng hai màn: Đăng ký và Viết đánh giá.

| Viewport | Back trong Viết đánh giá | Android Back khi mở lại độc lập |
|---|---|---|
| 360×800 dp | **FAIL**. Tâm `(120,108)` nằm trong status bar `y=[0,136)` px. Ảnh trước/sau cùng SHA-256, cây UI còn trên màn Viết đánh giá. | Về chi tiết phòng khám, CTA Viết đánh giá hiện lại. |
| 430×932 dp | **FAIL**. Tâm `(120,108)` nằm trong status bar `y=[0,158)` px. Ảnh trước/sau cùng SHA-256, cây UI còn trên màn Viết đánh giá. | Về chi tiết phòng khám, CTA Viết đánh giá hiện lại. |

Bounds của nút là `[48,36][192,180]` px tại cả hai viewport. Hai ảnh gốc cho thấy icon Quay lại và tiêu đề nằm trong vùng đồng hồ/thông báo. Không suy ra toàn hitbox không hoạt động hoặc mọi Android đều lỗi. Đã xác nhận thao tác mặc định không dùng được, nên giữ visual FAIL và ghi P1 chặn nghiệm thu; phím hệ thống là đường thay thế, không sửa lỗi nút trong app. Phép thử dùng production Vet Detail/Viết đánh giá trên emulator API 35; fixture phòng khám offline, không gửi đánh giá và không dùng TalkBack.

## Sửa gì trong QA và đã kiểm chứng gì

- Matcher yêu cầu package PawMate, dòng tên chính xác `PetHome Q7` và dấu nhận diện fixture `day122-back-triage`. Trên hai XML R53, matcher cũ RED exit `1`, mới GREEN exit `0`; đã kiểm tra nhãn sai, package sai, fixture sai và trùng node. Runner chỉ mở CTA được xác định duy nhất, giữ giới hạn cuộn. Không chạy lại Đăng ký trên APK cũ.
- Device runner exit `0` nghĩa là thu đủ **hai kết quả thất bại của nút Back trong app** và hoàn tất cleanup, không có nghĩa hai ca UI PASS. APK đã cài khớp hash R49; 852 pin nguồn production và gate gốc khớp lại. Không sửa Flutter production, backend, Supabase hoặc năng lực hệ thống.
- Khôi phục settings R54: hai mẫu đúng baseline tại 647 và 1.665 ms; Wi-Fi `1`, airplane `0`, kích thước/mật độ gốc, font `1.0`, accessibility `0`, không còn package QA. Process/serial/cổng owned đã dừng, config AVD gốc không đổi. Không sửa trạng thái cleanup lịch sử của R53. Không thấy tín hiệu fatal theo bộ lọc trên log R54; không suy ra đủ diagnostics toàn chiến dịch.
- Các fixture offline/readiness/restore chạy qua. Bootstrap 10/10 fixture đạt khi dùng cùng chế độ giữ timestamp JSON dạng chuỗi như runner R54, cùng thư mục fixture mới; hai lượt kiểm tra cấu hình sai không tính là PASS. Không thay đổi bootstrap cơ sở. `git diff --check` toàn repo vẫn báo dòng trống cuối ledger ngoài phạm vi R54; không sửa ledger cũ để làm xanh lệnh.

## Bằng chứng và điều kiện mở gate

- [Biên nhận R54 đã đối chiếu](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-triage-r54-20261118.json>) · [Hai lần đọc lại settings](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r54/restore-readback.json>).
- [Ảnh Viết đánh giá 360×800](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r54/ANDROID-P1-11-360x800-before.png>) · [Ảnh Viết đánh giá 430×932](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r54/ANDROID-P1-11-430x932-before.png>) · [Bằng chứng Đăng ký R53](<D:/My Playground/PawMate/docs/qa/day122/DAY122_BACK_TRIAGE_R53_20261118.md>).
- [Phạm vi sửa production đề xuất cho cả hai màn](<D:/My Playground/PawMate/docs/qa/day122/DAY122_DEVIATION_SAFE_AREA_BACK_R54_PROPOSAL.md>). Chưa áp dụng trong lane TEST.
- Giữ visual **78 PASS / 7 FAIL / 28 cần capture**, TalkBack thật **0/7**, quyền hệ thống gói bổ sung **5/5** đã chứng minh trước đó. Diagnostics theo interval chưa đủ. Chưa được mở Day 123.
