# Day 140 - Vòng đời tài khoản và consent (02/12/2026)

Tài liệu kỹ thuật, không phải ý kiến pháp lý. Căn cứ: DEC-04 đã duyệt 01/12/2026.

> Cập nhật 23/12/2026: người dùng tự xóa tài khoản được trong app (Cài đặt → Xóa tài khoản) và trên web tại `/delete-account`. Các dòng "Xóa tài khoản" bên dưới là trạng thái ngày 02/12/2026.

## T04 - Vòng đời tài khoản

| Việc | Trạng thái v1 | Cách xử lý |
|---|---|---|
| Xóa tài khoản | Không có trong v1 | Người dùng gửi yêu cầu tới duongngo0708@gmail.com; chủ dự án xử lý thủ công |
| Xuất dữ liệu | Không có trong v1 | Như trên |
| Báo cáo lạm dụng (report abuse) | Không có trong v1 | Như trên |

- App không có nút xóa, xuất hay báo cáo, và không có copy nào nói là có.
- Thêm các chức năng này cần duyệt deviation, API và SRS riêng trước khi viết code.
- Ảnh hưởng phát hành: store listing và trang chính sách phải ghi email hỗ trợ này và nói rõ yêu cầu được xử lý thủ công. [CẦN BỔ SUNG: thời hạn phản hồi cam kết]

## T05 - Consent

- v1 không lưu phiên bản consent. Consent duy nhất ở server là `contactPreference` của từng ca Rescue (`in_app` hoặc `phone_with_consent`), đổi được khi sửa draft.
- Hộp cam kết ở form nhận nuôi và hộp xác nhận khi gửi số điện thoại trong chat chỉ nằm ở client.
- Server không mở rộng việc công khai dữ liệu theo consent: `canViewPrivateContact` luôn false, nên cấp hay thu hồi đều không đổi dữ liệu trả về.
- Test: `backend/tests/day140-contact-consent.test.ts`, 6/6, gồm khách, chủ ca và người dùng khác.
- Giới hạn: chưa có lịch sử consent hay phiên bản điều khoản. Nếu sau này mở số điện thoại cho người khác thì phải thêm lịch sử consent trước.
