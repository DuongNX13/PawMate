# Day 28 - Reminder Calendar và Notification Center Status

## Verdict

**PASS cho scope Day 28; chuyển Day 29 được khuyến nghị.** P1-14/P1-15 đã có filter/snooze/status sync, unread badge/read-all/dismiss, target deep-link và offline-safe navigation. Không còn blocker sản phẩm Day 28.

## Implementation anchors

- `mobile/lib/features/reminders/data/reminder_api.dart`: endpoint snooze.
- `mobile/lib/features/reminders/presentation/reminder_calendar_screen.dart`: filter sheet, overdue state, snooze/done/delete mutation và cache invalidation.
- `mobile/lib/features/notifications/application/notification_providers.dart`: derived unread count.
- `mobile/lib/features/notifications/presentation/notification_center_screen.dart`: unread banner/read-all, dismiss, best-effort mark-read và target fallback.
- `mobile/test/features/reminders/reminder_calendar_screen_test.dart`.
- `mobile/test/features/notifications/notification_center_screen_test.dart`.
- `mobile/test/visual/day28_reminder_notification_golden_test.dart` và `mobile/test/visual/goldens/day28/`.

## Fresh evidence

- Focused mobile + golden: `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-105331-4b570721.filtered.txt` — **16 tests passed**.
- Backend reminder route: `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-105331-cd5e2836.filtered.txt` — **1 suite/1 test passed**.
- Full backend: **18 suites/95 tests passed**, build/lint/Prisma validation pass; coverage **84.73% statements / 84.58% lines**.
- Mobile analyze: `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-105409-273af4db.filtered.txt` — **0 issues**.
- Mobile APK: `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-105735-d5595da1.filtered.txt` — debug APK built.
- Harness audit: healthy, score 0, findings 0.

## Known residual gates

- Full `flutter test` executed but is **not green** because two pre-existing date-sensitive goldens fail: Day 27 Add Health Event (0.28%, date 17/07 vs baseline 16/07) and Day 19 Home (0.35%). Day 28 focused tests and goldens pass. Evidence: `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-105423-43751304.filtered.txt`.
- `npm audit --audit-level=high` reports 1 high, 2 moderate, 2 low vulnerabilities in the existing dependency tree. No dependency change was made for Day 28; remediation belongs to dependency/security lane.

## Sign-off recommendation

Accept Day 28 and advance to Day 29 feature-test work, while carrying the two date-sensitive golden failures and dependency audit findings as explicit follow-up items.
