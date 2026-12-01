# Day122-deviation — Safe area cho Quay lại trên Đăng ký và Viết đánh giá

**Đề xuất, chưa áp dụng.** Thay thế phạm vi đề xuất chỉ sửa Register. `D122-VIS-001` đã tái hiện native tại 360×800 và 430×932 trên cả [Đăng ký ở R53](<D:/My Playground/PawMate/docs/qa/day122/DAY122_BACK_TRIAGE_R53_20261118.md>) lẫn [Viết đánh giá ở R54](<D:/My Playground/PawMate/docs/qa/day122/DAY122_BACK_TRIAGE_R54_20261118.md>).

## Allowlist đề xuất

- `mobile/lib/features/auth/presentation/register_screen.dart`: giữ hero vẽ tới mép trên; bố trí Back dưới system inset thật thay vì chỉ dùng offset cố định. Giữ route đăng nhập và tham số hiện có.
- `mobile/lib/features/vets/presentation/vet_detail_screen.dart`: chỉ sửa vùng nội dung của Viết đánh giá; đặt hàng Back/tiêu đề dưới top safe area, margin dưới tiêu đề và cuộn còn dùng được. Không áp inset IME lần hai; giữ nguyên footer và luồng gửi đánh giá.
- Test focused cho hai màn, launcher/focused runner Android nếu cần. Không sửa shared navigation, router, flags, theme, backend, tài sản, dependency, gate cũ hoặc các màn khác. Preimage/hash riêng từng tệp trước khi sửa; rollback đúng diff của deviation.

## Bằng chứng cần đạt

1. RED trên code chưa sửa: kiểm tra toàn vùng chạm Back nằm dưới top inset thật ở 360×800 và 430×932; giữ hai receipt native trước sửa. Kiểm tra cả trường hợp top inset bằng 0.
2. GREEN: toàn hitbox dưới status bar, Back ≥48dp, giữ đích chính xác mỗi màn; IME mở khi nhập vẫn cuộn đến form và CTA, không trả nội dung sai sau Back. Chạy focused auth/vet/responsive tests và Flutter analyze.
3. Build APK QA mới với fingerprint đã khóa. Retest **4 ca native** (hai màn × hai viewport), từng ca có app Back/Android Back độc lập, ảnh trước/sau, XML, inset, command và đích. Với Đăng ký, ghi rõ giới hạn marker login của QA; không nhận đó là nghiệm thu authentication production.
4. Không thay thế proof TalkBack bằng XML hoặc tap ADB. Duy trì bằng chứng thiết bị, baseline, pin nguồn ngoài allowlist và hai lần đọc settings sau restore; không thay kết luận cũ nếu retest chưa đạt.

Sửa lỗi này không tự động chuyển Day 122 thành PASS. Vẫn phải đủ toàn bộ visual, TalkBack và diagnostics theo hợp đồng.
