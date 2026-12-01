# Day 122 — Baseline tự động cho D122-VIS-001

**Đã khóa RED cho bốn ca P1; chưa sửa production.** Bài kiểm thử bơm lại các số đo inset Android từ R53/R54 vào FlutterView, dùng màn Đăng ký và luồng mở Viết đánh giá thật với dữ liệu fixture. Không phải lượt emulator mới, không thay proof native đã giữ.

| Màn | Viewport | Y bắt đầu hitbox (dp) | Y dưới status bar cần đạt (dp) |
| --- | --- | ---: | ---: |
| Đăng ký | 360×800 | 16 | 45,33 |
| Đăng ký | 430×932 | 16 | 52,67 |
| Viết đánh giá | 360×800 | 12 | 45,33 |
| Viết đánh giá | 430×932 | 12 | 52,67 |

Mỗi case yêu cầu đúng một nút Quay lại, hitbox từ 48dp, toàn bộ cạnh trên nằm dưới inset, bấm đúng đích (login fixture hoặc chi tiết phòng khám) và không có exception. Hai case inset 0 kiểm luôn hành vi bấm Back; bốn case có inset dừng ở oracle hình học đúng như dự kiến trên production hiện tại. Không dùng widget tap để thay hành động chạm Android hoặc TalkBack.

## Lệnh và bằng chứng

- Từ `mobile`, chạy `flutter test --no-pub --dart-define=D122_RETEST_BACK_INSETS=true test/qa/day122_back_safe_area_retest_test.dart --reporter expanded`: exit **1**, 2 đối chứng PASS, 4 RED đúng `D122-VIS-001`. [Log RED](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-geometry-baseline-20261119/flutter-red.stdout.log>), SHA-256 `a5f02446002d088376024c2796f45abc65a5824cc735447e85466aa7f6e75abd`. Không bật bốn case đã biết đỏ trong bộ mặc định. Sau khi sửa phải chạy lại với cờ này và đòi đủ 6/6; hiện chưa có GREEN cho bốn case lỗi.
- Không truyền cờ khi chạy cùng `register_screen_test.dart`, `vet_detail_navigation_test.dart` và `day116_review_save_recovery_test.dart`: exit **0**, 20/20. [Log đối chứng và regression](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-geometry-baseline-20261119/flutter-controls.stdout.log>), SHA-256 `9a0468736ea8b7820338519316349435c20aaf396e23804cb4ca8bc8be223184`.
- `flutter analyze --no-pub test/qa/day122_back_safe_area_retest_test.dart`: exit **0**. [Tệp test](<D:/My Playground/PawMate/mobile/test/qa/day122_back_safe_area_retest_test.dart>), SHA-256 `5bd14be525b5808e6b13fd7ac806bfb806f6359835991ee87f73cfad37451c64`. Xác minh lại 852 pin source và SHA gate gốc, đều khớp baseline. Không chỉnh production hoặc build APK vì lượt này chỉ thêm test.

Day 122 vẫn **BLOCKED**; Day 123 chưa bắt đầu. [Deviation Back](<D:/My Playground/PawMate/docs/qa/day122/DAY122_DEVIATION_SAFE_AREA_BACK_R54_PROPOSAL.md>) vẫn chờ phạm vi FIX/RETEST riêng. Khi có phạm vi đó: giữ nguyên oracle, yêu cầu 6/6 widget, rồi chạy lại đúng bốn ca API 35 bằng nút Back trong app và giữ proof Android Back độc lập. Các lỗi visual khác và bảy hành trình TalkBack vẫn là tiêu chí riêng.
