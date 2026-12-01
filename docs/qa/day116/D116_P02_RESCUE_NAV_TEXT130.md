# D116-P02 — Nhãn Rescue bị cắt ở text 130%

Trạng thái: **OPEN / PRODUCT_DEFECT**, 14/10/2026. Nghĩa vụ C05 của plan đã duyệt; component navigation vẫn giữ nguyên, ngoài production allowlist D116-P01.

## Bằng chứng và nguyên nhân

Production owner: RescueHomeScreen, width320×568, Be Vietnam Pro thật, font scale1/1.3/2. Capture, semantics và RenderParagraph được thu trước assertion; không dùng OCR hoặc nhìn ảnh đơn lẻ làm oracle. Test cuối:2PASS/1FAIL, exit1. Full cuối:1005PASS/1FAIL/1skip; FAIL duy nhất là cùng witness text1.3.

Ở1.3: `Rescue` có `didExceedMaxLines=true`, available width56dp; rendered height23dp nhưng full text cần46dp/hai dòng. Nhãn giữ một dòng vì `labelLines = textScale > 1.3 ? 2 : 1`. Đúng1.3 không đủ chiều rộng nhưng không được xuống dòng. Ở1.0 và2.0 không exceed. Semantic label vẫn đầy đủ, cả năm touch target đạt≥48dp; đây là lỗi hiển thị nhãn, không phải mất action hay icon sai.

Basis: plan W5 yêu cầu phân giải C05 bằng glyph/semantics; invariants tiếng Việt/text wrapping và không truncation navigation. Production source `PawMateBottomNav` là nguồn geometry/icon đã khóa. Không sửa hoặc hồi quy gate Day114: witness lịch sử chỉ kiểm tra1.0 và2.0;1.3 là boundary mới, không phải phủ nhận kết quả text2 trước đó.

- [Witness](<D:/My Playground/PawMate/mobile/test/features/rescue/day116_navigation_geometry_test.dart>)
- [Lượt cuối](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/nav-c05-glyph-final-witness-r9.result.json>)
- [Ảnh text130](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/nav-c05-final-captures/R9-C05-Rescue-text1-3.png>)
- [Raw metrics/log](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/nav-c05-glyph-final-witness-r9.stdout.log>)

## Ranh giới và hướng sửa đề xuất

Chưa sửa `mobile/lib/core/widgets/pawmate_bottom_nav.dart`. Cần authority mở deviation riêng cho adaptive text layout của component này; không thay số/tab/route, icon Rescue, màu, physical-bottom anchoring hoặc business logic. Khi được phép, chọn số dòng từ chiều rộng label thực tế thay vì threshold font scale đơn lẻ, giữ text scaling thật. Regression phải giữ witness RED hiện có, rồi GREEN ở320/360/390/430 với1/1.2/1.3/1.4/2, active Rescue/Health, safe inset0/34; test semantic selection, actual tap route và nav sát đáy. Không chữa bằng clamp font hoặc bỏ assertion.

Hai lỗi harness đầu (thiếu provider import, semantics handle dispose quá muộn) giữ log/preimage riêng; không tính compile hoặc cleanup failure thành product RED. Final witness không còn các lỗi này. Không retry product failure để tìm xanh.
