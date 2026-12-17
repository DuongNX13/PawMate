# Day 29 - Health/Reminder/Notification Defect Ledger

| ID | Loại | Finding ban đầu | Cách xử lý | Bằng chứng đóng | Trạng thái |
|---|---|---|---|---|---|
| ENV-D29-001 | Test wiring | Android integration override trùng alias token và UI vẫn dùng Dio mặc định, nên chưa chứng minh API thật | Bỏ override alias trùng; override đúng `authenticatedDioProvider`; thêm teardown dữ liệu test | Hai Android/backend E2E đều 1/1 pass | CLOSED |
| ENV-D29-002 | Test journey | Harness thiếu route Add Health Event, selector tiếng Việt/FAB cũ và giả định widget luôn ở viewport | Khai báo route thật, dùng key ổn định, scroll trước thao tác và cập nhật selector đúng UI hiện tại | Health persistence E2E 1/1 pass | CLOSED |
| PROD-D29-001 | API validation | `vetId` không phải UUID có thể chạm Prisma và trả 500 | Validate optional `vetId` tại service; trả 400 `HEALTH_002`, field `vetId`; thêm route regression test | Pet routes 5/5; backend full 95/95; build/lint pass | CLOSED |
| TEST-D29-003 | Visual regression | Day 19/27 golden phụ thuộc `DateTime.now()`, làm baseline lệch theo ngày chạy | Thêm clock seam tùy chọn cho test, giữ runtime default và không thay baseline ảnh | Day 27/28 goldens 4/4; Home/Profile 2/2; full mobile green | CLOSED |
| TEST-D29-004 | Async E2E | Reminder save có race giữa animation/modal close và API persistence | Chờ modal thật sự đóng, sau đó bounded poll API; không dùng sleep mù | Reminder/Notification E2E 1/1 pass | CLOSED |

## Sign-off

- P0 mở: **0**.
- P1 mở: **0**.
- Lần chạy integration đầu đã phát hiện một 500 do `vetId`; lỗi sản phẩm đã được sửa và có regression test. Các lỗi harness còn lại cũng đã được đóng, không bị ghi nhận nhầm thành product blocker.
- Một test auth/session chủ động skip đã tồn tại trong suite; đây không phải defect Day 29 và không làm giảm coverage của matrix trên.

