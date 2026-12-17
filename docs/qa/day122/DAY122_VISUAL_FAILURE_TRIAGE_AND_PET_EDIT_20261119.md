# Day 122 — Phân loại 13 ca visual chưa đạt và sửa fixture Pet Edit

**Day 122 BLOCKED; Day 123 NOT_STARTED.** Đã sửa cách chuẩn bị ca Pet Edit trong harness, chưa nghiệm thu lại trên Android. Giữ nguyên số liệu từ R66: 100 visual PASS / 13 FAIL / 0 chờ phân loại; TalkBack 0/7. Không thay gate, roadmap, production hay ảnh lịch sử.

## Vòng phụ thuộc cần gỡ

Roadmap quy định Day 122 chỉ kiểm thử, phải không còn lỗi visual P0/P1 mới PASS; Day 123 chờ Day 122, còn Day 124 mới sửa lỗi Android/iOS và chờ cả Day 122 lẫn Day 123. `D122-VIS-001` đã có bốn lượt xác nhận bằng thao tác nút Quay lại trong app. Vòng phụ thuộc này tồn tại kể cả khi TalkBack đạt 7/7.

Đề xuất bỏ vòng bằng **deviation FIX/RETEST tách riêng** cho hai tệp Flutter trong [allowlist R54](<D:/My Playground/PawMate/docs/qa/day122/DAY122_DEVIATION_SAFE_AREA_BACK_R54_PROPOSAL.md>). Ghi deviation được duyệt vào ledger trước khi sửa; không mở Day 123/124 sớm, không đổi tiêu chí PASS hoặc ghi đè gate gốc. Các lỗi còn lại phải có kết luận theo tiêu chí đã khóa; bảng dưới đây không phải phê duyệt giảm mức hay miễn sửa.

## Hàng đợi chính xác

| Nhóm | Mã ca (tiền tố `ANDROID-`) | Việc cần làm |
| --- | --- | --- |
| P1 đã xác nhận · Auth/Vet | `P1-03-360x800`, `P1-03-430x932`, `P1-11-360x800`, `P1-11-430x932` | `D122-VIS-001`: sửa safe area trong phạm vi deviation; kiểm tra hitbox nút Quay lại bên dưới status bar, đích điều hướng, IME và phím Back Android độc lập. |
| Harness · Pets | `STRESS-PetEdit` | Fixture cũ là ảnh mèo đi cùng hồ sơ chó; thay bằng ảnh chó đã kiểm tra ở R27. Ca cũ tiếp tục FAIL đến khi có ảnh gốc và IME thật trên API35. |
| Sản phẩm · Notifications/Adoption | `STRESS-Notifications`, `STRESS-ShelterChat` | Tiêu đề thông báo rút gọn ở font 2.0; chữ quick reply bị cắt trong chip 36dp. Xác minh lại toàn tiêu đề/chips và composer với IME mở/đóng; không suy ra mức độ native hoặc TalkBack từ ảnh. |
| Sản phẩm · Rescue | `DT-04-360x800`, `DT-05-360x800`, `STRESS-RescueExpanded`, `STRESS-RescueSelected` | `D122-R61-COPY-01` ảnh hưởng cả bốn ca; riêng danh sách bung ở 360 còn `COPY-02`. Kiểm đúng nội dung đủ chữ, nav 5 tab giữ nguyên, collapse, marker, đóng thẻ và mở chi tiết. Lượt R62 chưa chứng minh đóng thẻ/mở chi tiết ở font 2.0. |
| Sản phẩm · Onboarding/Vet | `STRESS-Onboarding`, `STRESS-VetMap` | `D122-VIS-002` nội dung cuộn đè status bar; `D122-VIS-003` tiêu đề map lỗi chỉ còn 9 px sau chuyển trạng thái. Mức P2 là đề xuất; kiểm lại form/IME/CTA và chuyển trạng thái/Retry theo oracle, không miễn bằng ảnh tĩnh. |

Kiểm lại byte count và SHA-256 của 15 liên kết nối từ [R66](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/last-stress-r66-20261118.json>) đến [hàng đợi visual gốc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/reconciliation-20261110-visual/next-queue.json>): 13 ID duy nhất, một `TEST_DEFECT` và 12 ca có lỗi hiển thị ghi nhận. Bằng chứng trực tiếp: [Quay lại Đăng ký](<D:/My Playground/PawMate/docs/qa/day122/DAY122_BACK_TRIAGE_R53_20261118.md>), [Quay lại Viết đánh giá](<D:/My Playground/PawMate/docs/qa/day122/DAY122_BACK_TRIAGE_R54_20261118.md>), [Rescue 360](<D:/My Playground/PawMate/docs/qa/day122/DAY122_RESCUE_STATE_R61_20261118.md>), [Rescue stress](<D:/My Playground/PawMate/docs/qa/day122/DAY122_RESCUE_STRESS_R62_20261118.md>), [Onboarding/Vet stress](<D:/My Playground/PawMate/docs/qa/day122/DAY122_LAST_STRESS_R66_20261118.md>).

## Ca Pet Edit — đã xác minh đến đâu

- **RED (exit 1):** chạy `flutter test --no-pub --dart-define=D122_PET_EDIT_LEGACY_FIXTURE=true test/qa/day122_pet_edit_stress_recipe_test.dart --reporter expanded`. Harness cũ chọn `p1_05_mochi.png` thay cho `home_adoption_golden.png`, đúng điểm từng khiến ảnh R2 bị loại.
- **GREEN (exit 0, 12/12):** `flutter test --no-pub test/qa/day122_pet_edit_stress_recipe_test.dart test/qa/day122_closure_recipe_test.dart test/qa/day122_fixture_config_test.dart --reporter expanded`. Kiểm ảnh giải mã, giá trị đã điền, đưa bảy trường vào vùng cuộn nhìn thấy, và tên/nút Cập nhật hit-test được khi bàn phím **mô phỏng** mở. Bài kiểm tra không gửi dữ liệu.
- `flutter analyze --no-pub` trên đúng ba tệp mới exit 0. Lượt đầu lần lượt phát hiện import dư và thiếu ngoặc ở câu `if`; hai lỗi phân tích đã sửa. Không nâng toolchain hoặc dependency.
- [Entry API35](<D:/My Playground/PawMate/mobile/integration_test/day122_pet_edit_stress_native_test.dart>) dùng `ClosureCheckpoint` hiện hữu, dừng nếu không phải Android 320×568/font 2.0 hoặc thiếu hash build/source, yêu cầu bàn phím thật và đọc lại inset về 0 khi đóng. Hàng đợi stage: `avatar` → bảy key trường → `ime-open` → `ime-closed`. **NOT_RUN**: chưa build APK hoặc chạy thiết bị. Bước tiếp theo là nối host transport riêng cho mười checkpoint, giữ hai lần đọc metrics quanh ảnh, review PNG gốc và đóng cleanup/diagnostics. Không dùng lượt này để nghiệm thu TalkBack hay lưu hồ sơ thật.

Gate gốc SHA-256 `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`. Không mở emulator theo lượt một chạm R86 đã kết thúc. Bằng chứng TalkBack vẫn cần thao tác điều hướng, focus, video và kết quả theo từng journey.
