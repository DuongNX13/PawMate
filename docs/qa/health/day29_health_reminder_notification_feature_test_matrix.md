# Day 29 - Health/Reminder/Notification Test Matrix

| ID | Mức | Impact/State trace | Kịch bản và bằng chứng | Kết quả |
|---|---|---|---|---|
| D29-HRN-001 | P0 | P1-12/P1-13; Health event list; selected pet | Đổi từ Mochi sang Kem và xác nhận provider query dùng `petId=kem`, timeline chỉ hiển thị dữ liệu Kem; `health_timeline_screen_test.dart` | PASS |
| D29-HRN-002 | P0 | P1-13; event list/timeline | Tạo pet test, thêm Health event qua form/UI với backend thật, kiểm tra persistence và mở lại timeline; `health_backend_persistence_test.dart` | PASS |
| D29-HRN-003 | P0 | P1-14; next reminder/calendar | Tạo reminder qua Calendar UI, xác nhận record bằng API thật và state tồn tại sau khi modal đóng; `day6_reminder_notification_test.dart` | PASS |
| D29-HRN-004 | P0 | P1-14/P1-15; reminder due -> notification unread | Đẩy reminder tới hạn, nhận notification, mark-all-read và mở lại để xác nhận state bền vững; Android/backend E2E | PASS |
| D29-HRN-005 | P1 | Reminder list/Home/notification cache | Filter active/upcoming/overdue/done/all; snooze, mark-done, delete và invalidation liên màn hình; Reminder module tests | PASS |
| D29-HRN-006 | P1 | Notification state/deep-link | Read, read-all, dismiss, deep-link và offline-safe navigation; Notification module tests + backend routes | PASS |
| D29-HRN-007 | P1 | Health/Reminder/Notification error state | Auth/loading/empty/error, network failure, giữ draft và bounded async wait; focused widget/provider tests | PASS |
| D29-HRN-008 | P1 | Visual/a11y | Golden 390x844, accessibility/navigation checks và clock seam cho fixture ngày cố định; focused visual/a11y suite | PASS |
| D29-HRN-009 | P0 | Regression toàn hệ thống | Mobile 259 pass + 1 intentional skip; analyze 0 issue; backend 95/95; build/lint pass; production audit 0 vulnerability | PASS |
| D29-HRN-010 | P1 | Runtime readiness | API HealthGate pass và hai journey chạy trên Android emulator với backend/PostgreSQL/Redis local | PASS |

## Kết luận traceability

Toàn bộ testcase P0/P1 của Day 29 đã chạy. Mọi finding đều được gắn với Impact/State tương ứng trong bảng trên và defect ledger; không còn P0/P1 mở để chuyển sang Day 30.

