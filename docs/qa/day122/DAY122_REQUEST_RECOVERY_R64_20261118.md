# Day 122 R64 — Đơn nhận nuôi: danh sách trống và phục hồi lỗi

**Chốt visual PASS cho `ANDROID-STRESS-MyRequests`.** R63 đã xác nhận danh sách dài 12/12 đơn; R64 bổ sung hai trạng thái còn thiếu. Tổng: **100 visual PASS / 11 FAIL / 2 cần chụp thêm** trên 113. **Day 122 BLOCKED; Day 123 NOT_STARTED.**

## Kết quả trên Android

| Tình huống | Quan sát và kết quả thao tác |
|---|---|
| Không có đơn | Tiêu đề và giải thích đọc được ở cỡ chữ 2.0. Cuộn để thấy toàn bộ nút **Khám phá bé cần nhận nuôi**, chạm và đến marker QA của `/adoption`. |
| Lỗi tải rồi thử lại | Tiêu đề, giải thích và hai nút không đè lên nhau sau khi cuộn. Chạm **Thử lại** làm thông báo lỗi biến mất và xuất hiện đúng một đơn Mochi ở trạng thái **Đang xem xét**. |
| Lỗi tải rồi chọn Khám phá | Chạy riêng từ màn lỗi. Cuộn, chạm **Khám phá các bé**, đến marker QA của `/adoption`. |

Máy Android API 35, 320×568 dp tại 480 dpi, cỡ chữ hệ thống 2.0. Đây là màn production dùng nguồn dữ liệu offline QA; đích Khám phá là marker route, không phải xác minh nội dung Khám phá, dịch vụ backend hay quyền TalkBack. Không thay production hoặc cấu hình Supabase.

## Kiểm chứng

- Offline pub, analyze launcher và build debug QA đều exit 0. Thử locator chính xác và từ chối nhãn trùng/nút bị cắt: exit 0. Một lượt emulator exit 0, không cần correction.
- Biên bản ghi **12 cặp PNG/XML**, **6 ảnh gốc xem trực tiếp**, **3 khoảng log** không khớp mẫu fatal/ANR/Flutter error đã kiểm. Nút đã chạm khớp node có thể thao tác, tọa độ, kết quả sau chạm và đúng tiến trình app. Không quy bằng chứng 3 khoảng đó thành diagnostics toàn Day.
- Kiểm 852 pin nguồn, APK được cài có SHA-256 khớp bản QA `01195e0e708617213fea8081229c60ebeb97306cd582eb9b69e648339a8d461d`. Cấu hình emulator đọc lại khớp hai lần, dừng đúng clone; gate và AVD gốc không đổi.
- [Biên bản R64](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/request-recovery-r64-20261118.json>) · [Ảnh lỗi cùng hai nút](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r64/ANDROID-REQUEST-RECOVERY-Retry-seek-1.png>) · [Kết quả sau Thử lại](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r64/ANDROID-REQUEST-RECOVERY-Retry-destination.png>)

## Còn phải giải quyết

Hai hàng visual chưa đủ là Onboarding (giữa biểu mẫu/IME) và Vet Map (các nút trong thẻ location-denied/map-unavailable). Không lặp luồng Đơn nhận nuôi. Giữ 11 visual FAIL để chốt mức độ và owner theo contract; chưa có 7 journey TalkBack và chưa đủ diagnostics bắt buộc. Native permission supplemental đã được xác nhận riêng 5/5. Chưa mở Day 123.
