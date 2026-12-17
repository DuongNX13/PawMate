# Day 96 — Reminder Edit, Notification Center và Profile completion

## Defect đã sửa

Mobile thiếu Reminder Edit dù backend đã có PATCH. Đã bổ sung menu `Chỉnh sửa`, sheet prefill, PATCH mobile API, invalidate downstream providers và giữ nguyên draft khi update lỗi/conflict.

## Bằng chứng

- Controlled mutation red: action label bị thay đổi làm regression test exit `1`.
- Restored implementation green: reminder test file exit `0`.
- Reminder/Notification mobile, backend routes/job, responsive goldens và `flutter analyze` đều exit `0`.
- Production diff chỉ gồm hai file reminder trong allowlist; A0 mismatch `0`.

Kết luận authoritative: `day96-validation.json`.
