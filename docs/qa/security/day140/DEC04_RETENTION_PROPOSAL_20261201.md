# DEC-04 - Đề xuất giữ và xóa dữ liệu (01/12/2026)

Trạng thái: ĐÃ DUYỆT bởi chủ dự án qua chat 01/12/2026 ("ok tôi duyệt"): bảng thời hạn như đề xuất, xóa/xuất tài khoản hỗ trợ thủ công trong v1. Email hỗ trợ: duongngo0708@gmail.com (chủ dự án cung cấp 02/12/2026). Đây là đề xuất kỹ thuật, không phải ý kiến pháp lý.
Day 140 bị chặn cho tới khi các mục dưới được chốt (roadmap: không tự chọn policy pháp lý).

## Hiện trạng (kiểm từ prisma/schema.prisma và src, 01/12/2026)
- Không có job xóa định kỳ nào. Dữ liệu chỉ mất khi người dùng tự xóa (soft delete `deleted_at`) hoặc cascade.
- Không có chức năng xóa tài khoản hay xuất dữ liệu.
- GPS chính xác nằm ở 3 chỗ: `rescue_case_drafts.exact_*`, `rescue_case_private_locations`, `adoption_listings.latitude/longitude`.
- `sessions.ip_address` giữ IP đăng nhập; phiên có `expires_at` nhưng không bị dọn.
- `idempotency_records` có `expires_at` và index nhưng không có job dọn.
- `media_upload_sessions` hết hạn upload nhưng file staging không bị dọn.

## Đề xuất (mặc định nếu chủ dự án đồng ý)

| Dữ liệu | Giữ bao lâu | Xóa khi | Ghi chú |
|---|---|---|---|
| Draft Rescue chưa đăng (có GPS chính xác) | 30 ngày từ lần sửa cuối | Job hằng ngày xóa cứng | Draft đã đăng giữ theo ca |
| Vị trí chính xác của ca Rescue | Đến khi ca đóng + 30 ngày | Job xóa dòng private location | Tọa độ xấp xỉ công khai giữ lại |
| Phiên đăng nhập hết hạn (kèm IP) | 30 ngày sau `expires_at` | Job xóa | |
| Idempotency record | Đến `expires_at` | Job xóa | |
| Upload staging chưa hoàn tất | 24 giờ | Job xóa file và dòng | |
| Media bị soft delete | 30 ngày | Job xóa file và dòng | Không xóa media còn được tham chiếu |
| Sự kiện nội bộ trong `outbox_events` (bổ sung 30/12/2026, hiệu lực khi PR được duyệt) | 30 ngày | Job xóa | Không gồm nội dung tin nhắn. Giữ lại sự kiện xóa tài khoản chưa hoàn tất, dù cũ bao lâu |
| Thú cưng người dùng đã xóa, kèm ảnh, sổ sức khỏe, lịch nhắc (bổ sung 30/12/2026, hiệu lực khi PR được duyệt) | 30 ngày từ lúc xóa | Job xóa ảnh rồi xóa dòng | Xóa ảnh lỗi thì giữ dòng để lượt sau làm lại |
| Tin nhắn chat, đơn nhận nuôi | Giữ suốt đời tài khoản | Không job trong v1 | Dữ liệu chung hai bên; quyết định riêng |
| Log server | Theo mặc định của Render | Không đổi | Kiểm log không chứa GPS/token |
| Backup DB (Supabase) | Theo gói Supabase | Không đổi | Dữ liệu đã xóa còn trong backup tới khi hết hạn |
| Xóa tài khoản / xuất dữ liệu | Không có trong v1 | Hỗ trợ qua email, xử lý thủ công | Ghi rõ trong chính sách, không giả có nút |

## Cách chạy job (nếu duyệt)
- Mỗi job có chế độ dry-run (chỉ đếm), chạy dry-run trên production trước, chỉ xóa thật sau khi bạn xem số đếm.
- Ghi số dòng đã xóa vào log job; chạy lại không gây xóa thêm ngoài phạm vi.
- Thay đổi DB schema: không cần (dùng cột sẵn có).

## Cần chủ dự án quyết
1. Đồng ý bảng thời hạn trên, hoặc sửa số ngày.
2. Xóa tài khoản/xuất dữ liệu: "hỗ trợ thủ công qua email" trong v1, hay cần làm tính năng (sẽ thành Day riêng).
3. Email hỗ trợ dữ liệu dùng địa chỉ nào: duongngo0708@gmail.com.
