# Day 100 — Rescue Home collapse/expand — Báo cáo nghiệm thu

## Kết quả

`D100-EXIT-20260903: PASS` cho phạm vi DT-04. Rescue Home hiển thị tối đa năm ca gần nhất, mặc định thu gọn còn hai ca, mở rộng/thu gọn tại chỗ và không gọi phân trang. Trạng thái mở rộng được phục hồi sau app restoration.

## Thay đổi được phép

- `rescue_home_screen.dart`: thêm state collapse/expand cục bộ, giới hạn năm ca, semantic toggle, `AnimatedSize` và nhánh reduced-motion.
- Ba widget tests: giới hạn 5 ca, không gọi API khi expand, 320×568/text 2.0, reduced-motion, bottom navigation ở physical bottom và state restoration.
- Ba golden: collapsed/expanded 390×844 và expanded 320×568/text 2.0.
- Không sửa router, API contract, data model hoặc file bottom navigation.

## Bằng chứng bắt buộc

| Gate | Kết quả |
|---|---:|
| Counterfactual | RED quan sát được → GREEN |
| Focused DT-04 | 3/3 PASS |
| Rescue module | 90/90 PASS |
| Flutter analyze | 0 issue |
| Visual regression | 153/153 PASS |
| Flutter full regression | 789 PASS, 1 conditional skip |
| Golden Day 100 | 3/3 PASS; review original-size 3/3 |
| A0 protected rows | 7/8 exact; 1 authorized Rescue delta |
| Bottom navigation | exact hash, không sửa |
| Cleanup | `P:` 0; package config canonical; port 3000/5432/6379 0; QEMU 0 |

## Android và giới hạn bằng chứng

APK debug build thành công. Một harness integration tạm thời trên API 35 không tìm thấy key `rescue-map-preview` dù widget/module/full regression đều xanh. Sau một correction cycle, run vẫn lặp lại cùng failure class nên đã dừng; test tạm không hợp lệ được xóa và log thất bại được giữ nguyên. Đây không phải gate bắt buộc của Day 100 và không được trình bày như device PASS.

## Rà soát hình ảnh

- 390×844 collapsed/expanded: map còn vùng hữu ích, list không che navigation, CTA đổi đúng trạng thái.
- 320×568/text 2.0: không overflow, navigation giữ sát đáy, reduced-motion không dựng `AnimatedSize`.
- Ghi chú baseline A0: nhãn bottom navigation tiếp tục dùng reflow hai dòng có sẵn ở text scale 2.0. File và geometry navigation không đổi theo lock của Product Owner; đây không phải regression do Day 100.

## Gate chưa chạy lại

- Coverage threshold không phải contract Day 100; full regression đã chạy nhưng không claim coverage ≥80%.
- Dependency/security audit không chạy lại vì không có dependency change.
- Complexity dùng manual review + analyzer; không claim từ công cụ cyclomatic chuyên dụng.

Manifest máy đọc: `output-evidence/ui-v033-v034-runtime/day-100/windows/day100-validation.json`.
