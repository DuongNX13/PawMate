# Day 33 — UI rework G4 addendum (`UI-CC-2026-07-20`)

Ngày ký: 2026-07-21 (+07:00)

## Mục đích

Đây là addendum append-only cho Day 33 sau khi baseline thiết kế chuyển từ v0.27
sang v0.29/v0.30 Chocomint Compact. Tài liệu không ghi đè G4 lịch sử và không
đổi scope Day 34.

## Scope đã thực thi

- Rework: Days 9, 10, 13, 14, 18, 19, 23, 24, 27, 28.
- Revalidate: Days 6, 11, 12, 15, 16, 20, 21, 25, 26, 29, 30, 31, 32, 33.
- Unaffected: Days 1, 2, 3, 4, 5, 7, 8, 17, 22, 34.

## Gate result

| Tiêu chí G4 addendum | Kết quả |
|---|---|
| Chocomint semantic palette và Be Vietnam Pro | PASS |
| Compact CTA/nav và đúng Rescue shield | PASS |
| 16 Phase 1 screen/state coverage | PASS |
| Responsive 360/390/412/430 | PASS |
| Keyboard/focus/semantics/touch/overflow | PASS |
| Visual/golden suite | PASS — 48/48 |
| Full mobile regression | PASS — 276 pass, 1 intentional skip |
| Mobile line coverage | PASS — 80.23% |
| Flutter analyze / Android debug build | PASS / PASS |
| Backend lint/test/build/audit cross-impact | PASS |
| P0/P1 UI mở | 0 / 0 |

## Findings đã đóng

- CTA/nav được thu gọn theo v0.30 nhưng semantic hit target vẫn >=48 px.
- Rescue paw icon được thay bằng đúng shield v0.27 với Brown inactive và White
  active.
- Home Golden card ở 360 hiển thị đủ nội dung và action, không bị nav che.
- Header, body, field và button text dùng type roles nhất quán.
- Health 360 không cắt title/date/status; Reminder/Notification goldens không
  phụ thuộc clock thật; image-cache flake đã có guard.
- Runtime Pixel 7 API 34 xác minh field onboarding vẫn nhìn thấy khi keyboard mở.

## Known gaps không chặn UI G4

1. Backend branch coverage là 61.42%; repo không cấu hình Jest threshold và line
   coverage là 81.30%. Đây là debt cần theo dõi, không được hiểu là branch đã đạt
   80%.
2. Full backend run skip có chủ đích một Rescue DB integration suite khi không có
   DB flag. Suite này thuộc Day 34 và phải chạy với database thật trước Day 35.
3. Mobile có dependency upgrades khả dụng; không nâng trong UI change control.
4. Scoped rollback backup chứa source/manifest 87 file, không chứa binary golden
   cũ; Figma v0.29 và rollback node vẫn là source thiết kế gốc.

## Sign-off

`UI-CC-2026-07-20`: **PASS**. P0 = 0, P1 = 0. Baseline Phase 1 Chocomint
v0.29/v0.30 được ký để tiếp tục roadmap. Day 34 vẫn là row `IN PROGRESS` duy
nhất; chưa được mở Day 35 cho tới khi migration/repository/cloud proof của Day 34
đạt đầy đủ.

Evidence:

- [Wave gate report](../qa/ui-rework-2026-07-20/ui_rework_wave_gate_report.md)
- [Evidence manifest](../qa/ui-rework-2026-07-20/ui_rework_evidence_manifest.md)
- [Responsive visual review](../qa/ui-rework-2026-07-20/responsive_visual_review.md)
