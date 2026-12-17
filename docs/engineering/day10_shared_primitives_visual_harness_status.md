# Day 10 - Shared Primitives, App Shell và Visual Harness

## Kết luận

**PASS** ngày 13-07-2026. Scope Day 10 đã hoàn thành; không còn blocker active. Kết luận này chỉ xác nhận implementation foundation Day 10, không thay cho đợt kiểm thử độc lập Day 11.

## Phạm vi đã hoàn thành

- Triển khai shared primitives: TopBar, BottomNav, PageScaffold, FixedCTA, Button, Input, Card, Chip, Status, UploadTile, StateView, Skeleton và Toast.
- Chuẩn hóa loading/disabled/error semantics và vùng chạm 48 px cho control chính.
- Giữ nguyên app shell `Home / Vet / Health / Rescue / Profile` và route/prefix active canonical.
- Chuyển `PrimaryGradientButton` cũ thành adapter deprecated dùng `PawMateButton`.
- Tạo golden/reference-diff pilot cho app shell, form và offline state tại 360/390/412/430.
- Chứng minh visual guard thất bại khi chèn lệch có chủ ý.

## Defect phát hiện và xử lý trong ngày

| Defect | Root cause | Fix | Bằng chứng |
|---|---|---|---|
| Fixed CTA chiếm sai chiều cao và có thể che body | `LayoutBuilder` trong footer nhận toàn bộ chiều cao khả dụng | Tính chiều cao bar trực tiếp từ action, padding và safe area | Primitive geometry/widget test pass |
| Material icon có thể hiện thành ô vuông trong test renderer | Test chưa load `MaterialIcons` font thật | `loadPawMateTestFonts()` load cả Be Vietnam Pro và MaterialIcons | Auth visual proof và foundation golden pass |
| Golden app shell ban đầu thiếu 5 icon nav | Raster asset chưa decode xong khi capture | Pre-cache 5 asset trong `runAsync`, timeout 5 giây, sau đó mới capture | Contact sheet và 12 golden hiện đủ icon |
| Pre-cache thử nghiệm bị treo | Chờ image decode trong fake async | Chuyển riêng image decode sang `WidgetTester.runAsync` có stop timeout | Golden suite hoàn tất trong khoảng 4 giây |
| Screen reader không thấy nút xóa media đã upload | `ExcludeSemantics` của tile bao cả `IconButton` remove | Tách semantics của tile và remove action, thêm assertion theo tooltip/semantic label | Primitive accessibility test pass |

## Kết quả kiểm chứng

| Gate | Kết quả | Evidence |
|---|---:|---|
| Static foundation validator | 16/16 PASS | `temp/proof/day10_20260713/foundation_validator.log` |
| Focused widget/a11y/golden/auth visual | 27/27 PASS | `temp/proof/day10_20260713/focused_mobile_tests.log` |
| Full Flutter regression | 113/113 PASS | `temp/proof/day10_20260713/mobile_full_test.log` |
| Flutter analyze | 0 issue | `temp/proof/day10_20260713/mobile_analyze.log` |
| Git diff check | Exit 0 | `temp/proof/day10_20260713/git_diff_check.log` |
| Golden baselines | 12/12 present | `mobile/test/visual/goldens/day10/` |
| Intentional visual drift | Bị comparator từ chối như yêu cầu | `day10_foundation_golden_test.dart` |

`git diff --check` chỉ in cảnh báo quy đổi LF/CRLF của working tree Windows; không có whitespace error và exit code là 0.

Ba checklist Knowledge Vault được cấu hình trong global rule hiện không tồn tại tại đường dẫn dự kiến. Đây là process gap mức `INFO`, không phải blocker code; thay thế trong Day 10 là static validator, focused/full regression, analyze, diff check, code self-review và visual review. Chi tiết được lưu trong QA manifest.

## Visual QA

- App shell đã kiểm tra trực quan tại 360 và 390: icon/label 5 tab thẳng hàng, active state rõ, không overflow.
- Form đã kiểm tra tại 360: upload tile, label/input/helper text và fixed CTA không đè nhau.
- Offline state đã kiểm tra tại 430: icon, title, message và recovery actions cân đối, bottom nav không bị che.
- Contact sheet 12 viewport/surface được review để phát hiện wrap, crop và layout drift.

Evidence tổng hợp: `temp/proof/day10_20260713/day10_foundation_contact_sheet.png`.

## Khoản chuyển sang Day 11

Day 11 thực hiện kiểm thử độc lập sâu hơn cho focus traversal, disabled/loading/error permutations, route/back/deep-link, active route edge cases và defect triage. Không có feature mới được bắt đầu trước gate Day 11-12.
