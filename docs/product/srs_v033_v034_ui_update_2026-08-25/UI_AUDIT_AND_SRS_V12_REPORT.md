# PawMate UI Audit và SRS v1.2 — 25/08/2026

## Kết quả

- Đã rà soát lại 32 màn canonical v0.33, 28 contextual states, 8 runtime flag-off variants và bộ v0.34 gồm 113 responsive/cross-platform frames.
- Đã sửa 7 nhóm lỗi UI có bằng chứng rõ ràng; các frame bị ảnh hưởng đã được xuất lại và hash manifest v0.34 đã được làm mới.
- Đã tạo SRS Phase 1 và Phase 2 phiên bản v1.2, không ghi đè hai workbook v1.1.
- Mỗi SRS v1.2 có 25 sheet, gồm 16 screen contract, State Coverage 28 state, Flow/Coverage/Impact matrix và 4 sheet mới: `Change_Log_v1.2`, `UI_Delta_v1.2`, `Detail_Interactions`, `UI_QA_v1.2`.

## Lỗi UI đã sửa

| ID | Surface | Lỗi | Sửa |
|---|---|---|---|
| UI-FIX-01 | P1-04 OTP | Copy lỗi bị cắt | Hiển thị đủ “Mã OTP không chính xác. Vui lòng thử lại.”; wrap tự nhiên, không ellipsis |
| UI-FIX-02 | P1-11 Write Review | Địa danh “Hanoi” không dấu | Đổi thành “Hà Nội” |
| UI-FIX-03 | P1-14 Reminder | Nhãn pha Anh–Việt | Đổi thành “Tiêm nhắc lại quá hạn” |
| UI-FIX-04 | P2-12 Shelter Chat | Message bị rút gọn tùy tiện | Khôi phục câu đầy đủ và kiểm tra wrap ở canonical/responsive |
| UI-FIX-05 | UX-27 Empty Reviews | Còn CTA `Tải thêm đánh giá` khi danh sách rỗng | Ẩn CTA tải thêm; chỉ giữ `Viết đánh giá` |
| UI-FIX-06 | UX-28 Filtered No Results | Còn swipe/item actions của kết quả cũ | Ẩn action cũ; chỉ giữ recovery `Xóa bộ lọc` |
| UI-FIX-07 | P2-12 Android 360 | Tiêu đề sát/cấn mép phải | Căn lại vị trí, giữ nguyên text đầy đủ và safe padding |

## Hợp đồng UI mới đã bổ sung vào SRS

### Phase 1

- OTP error exact copy và quy tắc không truncate.
- Pet Detail và Pet Edit: route, field, owner scope, draft preservation, success/error states.
- Reminder Create/Edit Sheet: tiêu đề, ghi chú, ngày, giờ, lặp lại, CTA `Lưu lịch nhắc`.
- Vet Review List Sheet và UX-27: empty review chỉ có CTA tạo review; tải thêm chỉ xuất hiện khi còn dữ liệu.
- UX-28 cho Vet discovery: no-results ẩn action item cũ và cung cấp `Xóa bộ lọc`.
- Địa danh có dấu và nhãn reminder thuần tiếng Việt.

### Phase 2

- Rescue Home hỗ trợ collapse/expand 5 ca gần nhất, giữ map hữu ích và bottom navigation cố định.
- Tap marker hiển thị selected-case card với nút đóng và CTA `Xem chi tiết` tới P2-04.
- Report Review Sheet, Rescue Location Picker và Adoption Filter Sheet.
- Shelter Chat: message đầy đủ; quick replies `Đặt lịch hẹn`, `Hỏi về tính cách`, `Thủ tục nhận nuôi`; composer `Viết tin nhắn...`; nút gửi và giữ draft khi ST-21.
- 8 flag-off variants: không gọi API, không dùng dữ liệu giả, deep link về Feature Unavailable hoặc màn an toàn khi `rescueBrowse=false`/`rescueCreate=false`.
- UX-25..UX-28 có owner screen, trigger, recovery CTA và permission/state contract.

## Verification

### SRS Phase 1 v1.2

- OpenXML entries: PASS.
- Mở lại bằng Excel read-only: PASS.
- Required sheets: PASS.
- Primary screenshots: 16/16.
- Contextual state IDs/images: 28/28.
- Detail interaction previews: 4/4.
- Formula preservation: 0 → 0.
- Formula error text: 0.
- SHA-256: `b362ea61e3de589caa5ed7f1d210cd98352f897ccd65839d959172425cdbb1b9`.

### SRS Phase 2 v1.2

- OpenXML entries: PASS.
- Mở lại bằng Excel read-only: PASS.
- Required sheets: PASS.
- Primary screenshots: 16/16.
- Contextual state IDs/images: 28/28.
- Detail interaction previews: 6/6.
- Formula preservation: 0 → 0.
- Formula error text: 0.
- SHA-256: `eb63c0ed57754a5b8da6c26cd89549509aa5024c5cbea0f06ab8b50152940fbe`.

### v0.34 manifest

- Declared frames: 113.
- Recomputed files/hashes: 113.
- Missing/mismatch: 0.
- Manifest SHA-256: `68387b3957c88af806db0f7c26b0d2150e94b030e622a99bf6233fd236d637db`.

## Giới hạn và phần cần revalidate ở lane implementation

- Figma và screenshot trong SRS là design proof, không phải runtime proof.
- Chưa chạy lại Flutter/Android/iOS runtime, TalkBack hoặc VoiceOver trong lane tài liệu này.
- `officecli` không đọc được workbook do thiếu `System.Private.Xml`; Excel COM fallback đã được dùng theo quyền người dùng và hai workbook đã qua kiểm tra mở lại read-only.
- Excel `CopyPicture` tiếp tục lỗi sau một correction nên không có PNG preview của các sheet tài liệu mới. Cấu trúc, nội dung, shape count, ảnh nhúng và OpenXML đã được kiểm tra độc lập; không dùng lỗi renderer này để claim visual preview PASS.

