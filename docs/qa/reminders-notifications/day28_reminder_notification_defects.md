# Day 28 - Reminder/Notification Defect Ledger

| ID | Initial finding | Fix | Verification | Status |
|---|---|---|---|---|
| D28-001 | Nút bộ lọc Reminder chỉ hiển thị placeholder | Thêm bottom sheet filter active/upcoming/overdue/done/all và chip trạng thái | Reminder widget test, analyze | CLOSED |
| D28-002 | Backend có snooze nhưng mobile chưa có API/UI action | Thêm `snoozeReminder`, menu “Nhắc lại sau 1 giờ”, busy/error handling và cache invalidation | Reminder widget test + backend route test | CLOSED |
| D28-003 | Notification Center thiếu unread banner/count và read-all chỉ nằm ở HÔM NAY | Thêm unread banner có count/badge và CTA read-all ở trước mọi section | Notification widget test với unread chỉ ở TRƯỚC ĐÓ | CLOSED |
| D28-004 | Deep-link bị chặn nếu mark-read lỗi mạng | Mark-read là side effect best-effort; route được resolve trước và luôn mở khi widget còn mounted | Offline deep-link widget test | CLOSED |
| D28-005 | Hai golden cũ dùng ngày động và lệch baseline (Day 19/Day 27) | Không đổi baseline ngoài scope Day 28; ghi nhận để Day 29/visual stabilization xử lý bằng clock/fixed fixture | Full `flutter test` evidence | OPEN - OUT OF SCOPE |

## Sign-off

Day 28 product scope không còn blocker P1. D28-005 là lỗi baseline đã tồn tại ở các golden ngày trước, không nằm trong Reminder/Notification implementation; không được dùng để phủ nhận focused Day 28 sign-off nhưng phải giữ trên backlog trước full regression.
