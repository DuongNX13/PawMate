# Day 11 - Foundation Feature Test

## Kết luận

**DAY 11 PASS - FOUNDATION GATE G2 BLOCKED.**

Phạm vi kiểm thử độc lập Day 11 đã hoàn thành ngày 14-07-2026. Toàn bộ test
không liên quan đến defect đều pass, nhưng còn một defect `P1` mở:
`D11-FND-001 - fixed CTA bị bàn phím che`. Defect thuộc Day 12; vì vậy chưa được
phép coi foundation là sẵn sàng tích hợp và chưa bắt đầu feature Day 13.

## Phạm vi đã kiểm thử

- Token contract, 13 shared primitives và app shell canonical.
- Focus traversal, disabled/loading/error semantics và 4 state presentation.
- Top-bar back mặc định, route inventory thật và login deep-link query.
- Bottom-nav active state cho root route, route con và near-prefix boundary.
- Visual-diff helper: ảnh giống hệt, sai kích thước và drift có chủ ý.
- 12 golden cho app shell, form và state tại `360/390/412/430 x 844`.
- Full regression xuyên Auth, Pet, Vet, Health, Reminder, Notification, Profile
  và Rescue.

## Kết quả kiểm chứng

| Gate | Kết quả | Evidence |
|---|---:|---|
| Baseline trước test mới | `36/36 PASS` | `temp/proof/day11_20260714/baseline_foundation.log` |
| Reproduction defect keyboard | `12 PASS / 1 FAIL` | `temp/proof/day11_20260714/day11_new_tests_third_run.log` |
| Focused foundation cuối | `45 PASS / 1 SKIP` | `temp/proof/day11_20260714/focused_foundation_pass.log` |
| Full Flutter regression | `122 PASS / 1 SKIP` | `temp/proof/day11_20260714/full_mobile_test.log` |
| Flutter analyze | `0 issue` | `temp/proof/day11_20260714/flutter_analyze_pass.log` |
| Static foundation validator | `16/16 PASS` | `temp/proof/day11_20260714/foundation_validator.log` |
| Git diff check theo phạm vi | `exit 0` | Chỉ có cảnh báo LF/CRLF của Windows, không có whitespace error |

`1 SKIP` không phải test bị mất hoặc bỏ qua không lý do. Đây là regression test
gắn mã `D11-FND-001`; log đỏ đã được giữ lại trước khi skip để full regression
có thể kiểm tra phần còn lại. Day 12 phải bỏ skip sau khi sửa implementation.

## Coverage bổ sung trong Day 11

| ID | Coverage | Kết quả |
|---|---|---:|
| D11-T02 | Focus field 1 -> field 2 -> enabled CTA | PASS |
| D11-T03 | Fixed CTA so với software keyboard | FAIL, ghi `D11-FND-001` |
| D11-T04 | Loading/disabled/error semantics chính xác | PASS |
| D11-T05 | Empty/error/offline/success announcement và recovery | PASS |
| D11-T06 | Bottom-nav descendant route và near-prefix boundary | PASS |
| D11-T07 | 19 production routes và login deep-link query | PASS |
| D11-T08 | Visual diff giống hệt và dimension mismatch | PASS |
| D11-T09 | 12 golden + intentional drift guard | PASS |

## Defect đang mở

### D11-FND-001 - Fixed CTA bị bàn phím che

- Severity: `P1`.
- Reproduction: viewport `360x844`, keyboard inset `300px`.
- Expected: cạnh dưới CTA `<= y=544`.
- Actual: cạnh dưới CTA `y=818`.
- Impact: người dùng điền form dài có thể không nhìn thấy hoặc không bấm được
  CTA khi bàn phím đang mở.
- Owner: Day 12 Foundation Fix.
- Chi tiết: [Day 11 defect ledger](../qa/day11_foundation_defect_ledger.md).

## Review phạm vi

- Không sửa production UI, route hay business logic trong Day 11.
- Không đổi canonical navigation `Home / Vet / Health / Rescue / Profile`.
- Không tạo `P2-00 Home Dashboard`.
- Không có regression mới ngoài defect keyboard đã cô lập.
- Golden không được cập nhật để che visual drift.

## Sign-off và bước kế tiếp

Day 11 đạt DoD ở nghĩa **đã kiểm thử đủ và ghi nhận P0/P1 minh bạch**. Gate G2
chưa đạt. Day 12 phải sửa `D11-FND-001`, bỏ skip, chạy lại focused -> full ->
golden -> analyze và pilot integration trước khi cho phép bắt đầu Day 13.

Process gap còn giữ nguyên: ba file Knowledge Vault checklist được cấu hình ở
global rule chưa tồn tại trên máy. Các gate deterministic, full regression,
analyze, diff check và self-review được dùng làm bằng chứng thay thế; đây là mức
`INFO`, không phải blocker runtime.
