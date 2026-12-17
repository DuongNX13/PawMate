# Day122-deviation — Register Back bị status bar chặn

Trạng thái: **Đề xuất, chưa áp dụng.** Owner đề xuất: PawMate Mobile. Defect `D122-VIS-001`, P1 trên Register theo [bằng chứng Android R53](<D:/My Playground/PawMate/docs/qa/day122/DAY122_BACK_TRIAGE_R53_20261118.md>). Không mở rộng phạm vi sang Viết đánh giá trước khi có hai lượt Back native của màn đó.

## Phạm vi sửa hẹp

- Tệp production duy nhất: `mobile/lib/features/auth/presentation/register_screen.dart`; thêm test tập trung cho Register. Có thể chỉnh launcher và runner QA để đo lại, không đưa chúng vào binary production.
- Giữ ảnh hero phủ tới mép trên; dành vùng an toàn của Android cho nút bằng inset thật thay cho top offset cố định nằm dưới status bar. Giữ kích thước vùng chạm tối thiểu 48dp, thứ tự focus và nhãn `Quay lại`. Không thay đổi `_openLogin`, dữ liệu email/returnTo, router, form, API, flags, theme, dependency hoặc các màn khác.
- Rollback: khóa hash và lưu preimage của riêng các tệp được duyệt, hoàn tác đúng diff của deviation, không reset checkout bẩn hay sửa ảnh/log lịch sử.

## Bằng chứng bắt buộc

1. **RED:** trên code hiện tại, kiểm tra hitbox Back khi top inset tương ứng với R53, và giữ nguyên hai ca native chạm tâm không điều hướng.
2. **GREEN:** cùng kiểm tra geometry sau sửa (toàn hitbox dưới status bar), hitbox ≥ 48dp, callback đi `/auth/login` giữ tham số. Kiểm tra top inset bằng 0 không thay đổi bố cục, màn nhỏ có IME và form vẫn cuộn tới CTA. Lặp focused auth/responsive regression và `flutter analyze`; build QA mới, gắn hash với source cuối.
3. **Native retest:** chạm tâm Back tại 360×800 và 430×932, cặp ảnh + XML + system inset + action/destination; Android Back thử ở lần mở độc lập. Nếu pha TalkBack áp dụng, chứng minh focus/action thật riêng, không suy từ XML.
4. So pin production ngoài allowlist và gate gốc; chụp cleanup với hai mẫu baseline khớp, kết thúc đúng process/serial. Thất bại nào thì giữ first failure và không đóng defect cho đến khi retest đạt.

Sửa xong lỗi này chỉ gỡ một blocker; không tự động chuyển Day 122 thành PASS hay mở Day 123.
