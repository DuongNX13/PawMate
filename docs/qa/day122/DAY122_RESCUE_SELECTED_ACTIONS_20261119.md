# Day 122 — Đối soát hai thao tác Rescue Selected ở font 2.0

**Hai thao tác PASS trên Android API 35, 320×568 dp, cỡ chữ hệ thống 2.0.** Không đổi kết quả visual `D122-R61-COPY-01`; Day 122 vẫn BLOCKED, Day 123 NOT_STARTED.

| Thao tác | Kết quả quan sát |
| --- | --- |
| Chọn marker Mochi → đóng thẻ | Nút đóng nằm trọn trong vùng chạm. Thẻ biến mất, danh sách `5 ca gần nhất` trở lại; cuộn về đúng marker và xác minh `selected=false`. |
| Chọn lại marker → Xem chi tiết | CTA thuộc đúng thẻ Mochi. Mở màn `Tin báo` (nhãn trợ năng `Chi tiết tin báo`) có tên ca và đoạn nhận dạng duy nhất mà fixture chỉ trả về khi nhận đúng mã ca. |

Lượt này dùng production widgets với router/nội dung QA ngoại tuyến; không kiểm map/cloud thật, thao tác TalkBack, hoặc nút Back của màn chi tiết. Các ảnh cũng tiếp tục cho thấy `Gửi thông tin…` bị cắt: không nâng verdict visual dù luồng thao tác đạt.

## Kiểm tra và bằng chứng

- Runner R62-c1 dừng trước hai thao tác vì điều kiện độc lập `row0` phải vừa một viewport. `Invoke-RescueSelectedActions.ps1 -Mode Legacy` tái hiện điều kiện thất bại (exit 1). `-Mode Fixture` tìm được hai nút thuộc thẻ đúng trong XML gốc và từ chối thẻ sai hoặc tiêu đề đúng nhưng tên ca sai (exit 0).
- `flutter test --no-pub test/qa/day122_rescue_selected_fixture_test.dart --dart-define=D122_LEGACY_RESCUE_DETAIL=true` exit 1 vì chi tiết cũ trả LuLu; bỏ biến đối chứng, test đạt 1/1. Analyze launcher và build APK debug QA exit 0. `native-metrics.test.mjs` đạt 9/9.
- `Invoke-RescueSelectedActions.ps1 -Mode Device` exit 0, một lượt boot. Cài đúng APK SHA-256 `9ba8aae6031fe41b8e19c396ef1629bc84a8797c6250f38a11e412b2ff4a726b`, đọc lại 960×1704 px, 480 dpi, font scale 2.0. Đối chiếu bốn lệnh chạm với vùng nút, trạng thái trước/sau và XML của app. Đã xem năm ảnh PNG gốc.
- `reconcile-rescue-selected-actions.mjs` từ chối thiếu hash ảnh đã review (exit 1) và chấp nhận đủ năm ảnh (exit 0). Xác minh 852 pin nguồn production, gate gốc không đổi; hai lần đọc lại settings khớp snapshot, dừng đúng emulator, serial/cổng không còn. Trong 14.011 dòng log giữa hai marker, không thấy chữ ký crash, ANR, platform error hoặc dòng E của PID app 3669 theo bộ lọc đã chạy; không suy rộng ra toàn Day 122.
- [Biên bản xác minh đã khóa](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/rescue-selected-actions-20261119.json>), SHA-256 `e5824fe440302ad4ff13e452cfc4ae1cd1525a1bdeadc8bd9c41cd9b0ca0c2b8`.
- Ảnh gốc: [Nút đóng trên đúng thẻ](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-rescue-selected-actions/ANDROID-STRESS-RescueSelected-seek-close-3.png>), [Danh sách sau khi đóng](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-rescue-selected-actions/ANDROID-STRESS-RescueSelected-dismissed.png>), [Màn chi tiết Mochi](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-rescue-selected-actions/ANDROID-STRESS-RescueSelected-detail-destination-1.png>).

Giữ số liệu tổng **100/113 visual PASS, 13 FAIL; 5/5 permission; TalkBack thật 0/7**. Bằng chứng này khép khoảng trống hai thao tác Rescue, không khép các lỗi visual, TalkBack hay final diagnostics trên bản retest.
