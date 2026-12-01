# Day 28 - Reminder Calendar và Notification Center Test Plan

## Scope và nguồn yêu cầu

Day 28 triển khai P1-14 Reminder Calendar và P1-15 Notification Center theo roadmap và SRS Phase 1. Phạm vi gồm calendar/list, trạng thái scheduled/overdue/done, snooze, delete, đồng bộ home/notification cache, read/read-all/dismiss, unread badge, target route, quyền truy cập và các trạng thái loading/empty/error/offline.

- Roadmap: `docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md`, Day 28 lines 321-331.
- SRS: `docs/product/PawMate_SRS_Phase1_ScreenBased_v0_19_DesignAligned_27-05-2026.xlsx`, P1-14/P1-15.
- API/ownership: backend reminder và notification routes/services, cùng `backend/tests/reminder.routes.test.ts`.

## Traceable matrix

| ID | Requirement | Verification | Result |
|---|---|---|---|
| D28-01 | Lọc active/upcoming/overdue/done/all | `reminder_calendar_screen_test.dart` | PASS |
| D28-02 | Snooze và mark-done cập nhật list, upcoming và notification cache | Day 28 widget test + provider invalidation | PASS |
| D28-03 | Overdue có phân biệt trực quan | Reminder golden 390 + widget assertion `TRỄ HẠN` | PASS |
| D28-04 | Read một notification và mở target route | Notification widget test | PASS |
| D28-05 | Read-all hiển thị được cả khi unread chỉ nằm ở section TRƯỚC ĐÓ | Day 28 previous-notification widget test | PASS |
| D28-06 | Unread badge/count không stale sau read-all/dismiss | Banner + derived unread provider + widget tests | PASS |
| D28-07 | Dismiss làm mới list và empty state | Day 28 dismiss widget test | PASS |
| D28-08 | Deep-link vẫn mở target khi mark-read lỗi offline | Day 28 offline widget test | PASS |
| D28-09 | Backend snooze/mark-done/read-all/dismiss và ownership | `npm test -- --runTestsByPath tests/reminder.routes.test.ts` | PASS |
| D28-10 | Golden 390x844 cho Reminder và Notification | `day28_reminder_notification_golden_test.dart` | PASS |

## Accessibility và state coverage

- Viewport 390x844 được kiểm tra bằng golden và widget tests.
- Reminder có test text scale 1.1 và create flow text scale 1.3; notification flow giữ CTA trong trạng thái banner/unread.
- Loading, error, empty và refresh paths được giữ nguyên; lỗi mark-read không chặn navigation.
- Notification target route dùng màn hình thật và fallback `/profile` cho loại notification không có target đặc hiệu.
