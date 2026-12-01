# PawMate Day 11 - Foundation Defect Ledger

## Tổng quan

- P0 mở: `0`.
- P1 mở: `0`.
- P2 mở: `0`.
- Defect P1 của Day 11 đã được xử lý và xác nhận tại `Day 12 - Foundation Fix, Verify và Integration`.
- Day 11 vẫn giữ nguyên là snapshot kiểm thử; implementation change nằm trong Day 12.

## D11-FND-001 - Fixed CTA bị bàn phím che

| Trường | Giá trị |
|---|---|
| Severity | `P1` |
| Status | `RESOLVED_DAY12` |
| Phạm vi | `PawMatePageScaffold` + `PawMateFixedCtaBar` |
| Viewport | `360x844`, software keyboard inset `300px` |
| Expected | Cạnh dưới CTA không vượt quá mép trên bàn phím tại `y=544` |
| Actual trước fix | CTA có bounds `Rect.fromLTRB(150.9, 798.0, 209.1, 818.0)` |
| Actual sau fix | Test đo bounds CTA và xác nhận đáy không vượt `y=544` với inset bàn phím `300px` |
| User impact | CTA của form dài có thể bị bàn phím che, người dùng không thấy hoặc không thể bấm để tiếp tục |
| Owner | Day 12 Foundation Fix |
| Regression test | `mobile/test/core/widgets/pawmate_foundation_interaction_test.dart` |
| Evidence trước fix | `temp/proof/day11_20260714/day11_new_tests_third_run.log` |
| Evidence sau fix | `temp/proof/day11_20260714/day12_post_fix_cta_v2.log` |

### Cách tái hiện

```powershell
cd "D:\My Playground\PawMate\mobile"
& "D:\mp\tools\flutter\bin\flutter.bat" test --no-pub `
  test/core/widgets/pawmate_foundation_interaction_test.dart `
  --plain-name "fixed CTA remains above a 300px software keyboard"
```

Ở Day 11, test được để ở trạng thái `skip` sau khi đã lưu log đỏ để cô lập defect.
Tại Day 12, `skip` đã được bỏ, implementation đã được sửa và test chuyển sang xanh.

### Cách xử lý tại Day 12

`PawMateFixedCtaBar` tách chiều cao hàng action khỏi phần inset bàn phím. Khi IME mở,
bar dành phần inset ở phía dưới hàng action thay vì để `Row`/`Expanded` kéo giãn
button theo chiều dọc. Vì vậy CTA vẫn giữ kích thước điều khiển chuẩn và nằm phía
trên mép bàn phím.

- Implementation: `mobile/lib/core/widgets/pawmate_fixed_cta_bar.dart:51-100`.
- Regression test: `mobile/test/core/widgets/pawmate_foundation_interaction_test.dart:58-88`.
- Focused foundation: `46/46` pass.
- Full mobile: `123/123` pass.

### Điều kiện đóng

1. CTA nằm trên keyboard ở viewport `360x844` và không gây overflow.
2. Test `D11-FND-001` được bỏ `skip` và pass.
3. Full mobile test, foundation golden và `flutter analyze` vẫn pass.
4. Kiểm tra thêm `390/412/430` hoặc emulator để loại trừ sai lệch do viewport.

### Kết luận điều kiện đóng

Điều kiện 1-3 đã đạt. Điều kiện 4 đã được phủ bằng test foundation/golden ở
`360/390/412/430`; APK/emulator proof chưa thể chạy vì blocker Gradle được ghi tại
Day 12 report, không phải do defect CTA.
