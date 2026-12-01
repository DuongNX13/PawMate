# PawMate Day 11 - Foundation Test Matrix

## Phạm vi

Day 11 kiểm thử độc lập output Day 9-10. Không triển khai feature mới và không
sửa defect trong ngày kiểm thử; defect được ghi lại để xử lý tại Day 12.

| ID | Vùng rủi ro | Bằng chứng trước Day 11 | Khoảng trống | Proof Day 11 | Lớp test | Tiêu chí đạt |
|---|---|---|---|---|---|---|
| D11-T01 | Token contract | Exact color, spacing, radius, shadow, type và control defaults | Không | Chạy lại `design_token_contract_test.dart` | Unit | Tất cả contract pass |
| D11-T02 | Primitive interaction | Tap, loading, disabled, error, upload, state view có test cơ bản | Chưa có focus order và semantics chi tiết | `pawmate_foundation_interaction_test.dart` | Widget/Semantics | Focus đúng thứ tự; loading/disabled/error được thông báo đúng |
| D11-T03 | Keyboard và fixed CTA | CTA có geometry test khi text scale lớn | Chưa có keyboard inset proof | `pawmate_foundation_interaction_test.dart` | Widget | CTA không nằm sau keyboard tại 360x844 |
| D11-T04 | Top-bar back | Custom `onBack` có test | Default `Navigator.maybePop` chưa có proof | `pawmate_foundation_interaction_test.dart` | Widget | Back pop về screen trước |
| D11-T05 | State coverage | Offline state và toast có test | Empty/error/success chưa được kiểm chứng cùng contract | `pawmate_foundation_interaction_test.dart` | Widget/Semantics | 4 state có icon, announcement và recovery action |
| D11-T06 | Bottom-nav active state | Root route và asset/color có test | Route con và prefix gần giống chưa có test | `pawmate_bottom_nav_accessibility_test.dart` | Unit/Widget | Route con active đúng; `/rescuers` không match `/rescue` |
| D11-T07 | Router contract | Feature tests dùng router cục bộ | Chưa proof production router inventory/deep-link query | `app_router_contract_test.dart` | Unit/Widget | Route inventory đúng; email/verified query đến Login đúng |
| D11-T08 | Visual diff engine | Golden 4 viewport và intentional drift có proof | Chưa proof identical/dimension mismatch | `visual_diff_helpers_test.dart` | Visual utility | Same image = 0%; khác size bị reject |
| D11-T09 | Responsive visual | 12 golden tại 360/390/412/430 | Không | Chạy lại `day10_foundation_golden_test.dart` | Golden | 12 baseline và negative guard pass |
| D11-T10 | Regression gần nhất | Day 10 full suite 113/113 | Cần chạy lại sau test mới | `flutter test --no-pub` | Full mobile | Không regression mới |

## Defect policy

- `P0`: crash, mất dữ liệu, không thể điều hướng hoặc môi trường test không chạy.
- `P1`: keyboard che CTA, active tab sai, deep-link mất dữ liệu, primitive không
  thể thao tác bằng focus/semantics.
- `P2`: sai lệch presentation không chặn flow.
- Day 11 chỉ ghi severity, reproduction, evidence và owner `Day 12 Foundation Fix`.

## Exit criteria

- Tất cả primitive trong barrel `pawmate_ui.dart` có proof trực tiếp hoặc qua harness.
- Tất cả gap D11-T02 đến D11-T08 có test deterministic.
- Focused suite, full mobile suite và analyze có kết quả lưu tại
  `temp/proof/day11_20260714/`.
- Tất cả P0/P1 nếu phát hiện được ghi trong defect ledger, không ẩn lỗi bằng cách
  sửa implementation trong Day 11.

## Kết quả thực thi

- Focused foundation: `45 PASS / 1 SKIP`.
- Full mobile: `122 PASS / 1 SKIP`.
- Static validator: `16/16 PASS`.
- Flutter analyze: `0 issue`.
- P0 mở: `0`; P1 mở: `1` (`D11-FND-001`).
- Day 11 test scope hoàn tất; Gate G2 vẫn bị chặn đến khi Day 12 sửa defect,
  bỏ skip và chạy lại toàn bộ regression.
