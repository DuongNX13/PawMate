# Day 102 — Review tin báo mất trước publish

Ngày: 04/09/2026. Kết luận: **PASS trong phạm vi mobile implementation / kiểm chứng Windows của Day 102**.

## Phạm vi và quyết định

- Dependency Day 101 PASS được xác minh từ gate, ledger và checkpoint mới nhất.
- Làm đúng roadmap Day 102: review tin báo mất trước publish. Matrix Day 81 dùng cùng nhãn DT-08 cho báo cáo vi phạm; chức năng moderation đó không nằm trong thay đổi này và không được claim đã hoàn tất.
- Ba file production: `rescue_create_provider.dart`, `rescue_info_form_screen.dart`, `rescue_report_review_sheet.dart`.
- Không thay API/schema/backend, feature flags, router, bottom navigation hoặc năm anchor. Không cập nhật Figma/SRS ở Day này.

## Kết quả thực hiện

| Yêu cầu | Kết quả và bằng chứng |
|---|---|
| Review trước publish | CTA trên P2-03 mở sheet, chưa gọi write API; chỉ CTA xác nhận trong sheet mới đăng |
| Tổng hợp tin | Tên/loài/giống, thời gian local, dấu hiệu nhận dạng, biệt danh/tính cách và số ảnh/video đã chọn |
| Contact privacy | Mặc định an toàn dùng `in_app`; switch dùng enum API hiện có, giữ lựa chọn rõ ràng của người dùng |
| Location privacy | Switch `Ẩn số nhà trong địa chỉ gửi đi` dùng policy hiện có; cập nhật địa chỉ qua field `exactLocation` private hiện hữu, không thêm public-coordinate field |
| Validation | Tổng hợp thiếu dữ liệu hai bước + xác nhận media; CTA disabled khi lỗi; chặn số điện thoại trong mô tả khi dùng contact in-app |
| Chốt tại provider | Review fingerprint gắn draft + privacy + media; chỉnh draft sau xác nhận buộc review lại; chặn double publish |
| Quay lại | Giữ nội dung, media và privacy choices; không gọi API khi chỉ mở/đóng sheet |
| Lỗi / thành công | Lỗi mạng/auth giữ draft và cho retry; thành công xóa draft, invalidate Home và điều hướng `/rescue` như trước |
| Responsive | Nội dung scroll, text wrap, CTA nở theo chữ; sheet dùng safe area và padding IME; không thay locked navigation |

Không render tọa độ chính xác trong sheet. House-number redaction không phải bộ phát hiện mọi dữ liệu nhạy cảm trong văn bản/ảnh; người dùng vẫn phải kiểm tra media. Real Location Picker và end-to-end privacy integration thuộc Day 103/104.

## Kiểm chứng đã chạy

Runner: `scripts/qa/day102/Invoke-Day102Flutter.ps1`, cwd `P:\PawMate\mobile`, alias P tạm trỏ về workspace để tránh Flutter native-assets lỗi đường dẫn chứa khoảng trắng. Mỗi lệnh giữ riêng stdout, stderr, exit code, thời điểm.

| Gate | Command / artifact | Kết quả |
|---|---|---|
| Red trước implementation | `flutter test --no-pub test/features/rescue/day102_report_review_test.dart` | Exit 1, thiếu review sheet đúng kỳ vọng |
| Counterfactual review gate | Bỏ có kiểm soát kiểm tra fingerprint; chạy test `publish requires current review...` | Exit 1: thực tế publish true khi kỳ vọng false; đã khôi phục guard |
| Focused flow/integration | Day 42 + Day 43 + sáu test Day 102 | 9 PASS, exit 0 |
| Full final regression | `flutter test --no-pub --coverage` | **807 PASS + 1 conditional skip**, exit 0 |
| Coverage | `lcov.info` | **15000/17419 = 86,11% line coverage** |
| Analyze | `flutter analyze --no-pub` | No issues, exit 0 |
| Android compile | `flutter build apk --debug --no-pub` | Exit 0; không phải device-run proof |
| Format | `dart format --output=none --set-exit-if-changed` trên 9 file Dart | 0 changed, exit 0 |
| Whitespace | `git diff --check` scoped | Exit 0; chỉ cảnh báo LF/CRLF của Git |
| Artifact verification | `scripts/qa/day102/Complete-Day102Evidence.ps1` | PASS, exit 0 |

Một skip là `auth_logout_api_integration_test.dart`: cần `RUN_LOCAL_AUTH_INTEGRATION`, backend local và account test đã seed. Đây là điều kiện baseline, không phải Day 102 bỏ qua test mới.

Hai test flow Day 42/43 được cập nhật để thực hiện bước Review mới trước khi kiểm tra publish/reset/Home sync; không bỏ assertions nghiệp vụ. Hai cảnh báo analyzer thiếu braces đã sửa. Log thất bại ban đầu được giữ nguyên, không thay bằng log xanh.

## Visual review

Bốn PNG tại `mobile/test/visual/goldens/day102` đã mở và đọc trực tiếp:

- 390×844: summary và phần privacy/actions sau scroll.
- 430×932: summary.
- 320×568, text 2×: validation và hai CTA sau scroll.

Không có Flutter overflow trong fixtures; hai CTA ở chữ 2× wrap/nở theo nội dung. Cắt nội dung ở mép scroll viewport là hành vi scroll, không phải truncate trường/CTA. Tái sử dụng Be Vietnam Pro, AppTokens, PawMateButton và native switches/checkbox/sheet theo `codex-uiux-master`; không cần generate bitmap vì không thiếu imagery. Không claim pixel-perfect với Figma hoặc whole-app accessibility.

## Evidence, rollback và giới hạn

- Manifest: `output-evidence/ui-v033-v034-runtime/day-102/windows/day102-validation.json` — log hashes, source hashes, golden hashes, coverage, APK và cleanup.
- APK SHA-256: `66fced71adb8660b3b180cfc83b2887c799660a368edb00f04dc2e9ba77242ac`; 220749982 bytes.
- Nav/router + Rescue Home so với Day 101 không đổi hash; bốn anchor còn lại khớp A0. Không rebaseline A0.
- P alias đã gỡ; package config canonical; `local.properties` đã khôi phục SDK path D.
- Rollback chỉ ba file production trong allowlist: phục hồi hai file có baseline, loại bỏ sheet mới sau khi kiểm tra không có thay đổi tiếp nối; test originals trong `windows/baseline`. Không reset dirty worktree.
- Android/iOS device journeys, TalkBack/VoiceOver, CI hosted build và audit dependency mới **chưa chạy**. Không đổi dependency/backend; không claim release gate hay security audit toàn app.
- Không commit/push. Không sửa permanent memory/rule; bài học review-before-publish đã khóa bằng regression test thay vì thêm rule trùng.

Day 103 sẵn sàng theo dependency, chưa bắt đầu trong yêu cầu Day 102.
