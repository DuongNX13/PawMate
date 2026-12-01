# UI-CC-2026-07-20 — Evidence manifest

Ngày chốt: 2026-07-21 (+07:00)

## Source và rollback

| Artifact | Kết quả |
|---|---|
| Figma file | `zPyYIN058igxtbj44G30o8` |
| v0.29 full flow | node `442:2` |
| v0.30 responsive | node `444:3050` |
| Rollback snapshot | node `447:4266` |
| Scoped source backup | `docs/design/artifacts/ui-rework-backup-2026-07-20/` — 87 file |
| Backup manifest SHA-256 | `2D9087EC1D7B03C941C110F32A152BDDFD7D0B8ED38AD4C7F252C307254F59DB` |
| Rescue icon | `mobile/assets/icons/navigation/rescue.png` |
| Rescue icon SHA-256 | `E792BDE17FA24BF937A181E0EFFCC0215EDE24E9E814E0F05B6239AB6EEFD939` |

Backup là snapshot source có manifest trước rework. Figma v0.29 và rollback node là
source thiết kế gốc. Binary golden cũ không nằm trong scoped backup; golden mới chỉ
được cập nhật sau khi test diff và manual visual review đạt.

## Mobile gates

| Gate | Kết quả | Raw evidence |
|---|---|---|
| Final analyze | PASS — 0 issue | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-090705-b2067997.raw.txt` |
| Pet + Health focused | PASS — 53/53 | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-085737-3502f9ec.raw.txt` |
| Visual/golden | PASS — 48/48 | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-085811-2b91cf8d.raw.txt` |
| Full Flutter + coverage | PASS — 276 pass, 1 intentional skip | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-085835-dbab250a.raw.txt` |
| Line coverage | PASS — 6549/8163 = 80.23% | `mobile/coverage/lcov.info` |
| lcov SHA-256 | `3A63C4281BE86C8513A71BB3DE554482834468E6757F71FD310E3CD4C735B0DE` | — |
| Android debug build | PASS | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-090207-8b72e1f3.raw.txt` |
| APK SHA-256 | `37AF3A0F79998C7BF255B75F0F532CD6B7B46B30B7EB981A55567F7512C938FF` | `mobile/build/app/outputs/flutter-apk/app-debug.apk` |

Golden master hiện có 44 PNG. Visual test count lớn hơn số PNG vì một số test
kiểm tra semantics/bounds/state mà không tạo thêm master.

## Backend change-control gates

UI change control không sửa scope Rescue backend, nhưng full regression vẫn được
chạy để phát hiện cross-impact.

| Gate | Kết quả | Raw evidence |
|---|---|---|
| Lint | PASS | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-085922-9fd405eb.raw.txt` |
| Tests | PASS — 19 suites/98 tests; 1 DB integration suite intentionally skipped | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-090001-1cbc1931.raw.txt` |
| Build | PASS | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-090055-9341043d.raw.txt` |
| Coverage | PASS command — lines 81.30%, statements 81.24%, functions 83.93%, branches 61.42% | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-090103-ad1781c5.raw.txt` |
| Production dependency audit | PASS — 0 vulnerability | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-090157-a0c9b25a.raw.txt` |

Backend không cấu hình Jest coverage threshold; line coverage vượt gate 80% của
checklist, branch coverage 61.42% được ghi nhận là khoảng trống chất lượng chứ
không được báo cáo như đã đạt 80%. Suite DB bị skip trong full run là
`tests/rescue.persistence.integration.test.ts`, có điều kiện `describeDatabase`;
nó thuộc gate Day 34 và phải chạy với database thật trước khi mở Day 35.

## Runtime screenshot proof

| Artifact | SHA-256 | Kết luận |
|---|---|---|
| `output-evidence/ui-rework-2026-07-20/emulator-pixel7-runtime-final-ready.png` | `6550119E1A800930D28B0A1CEBACC6B40415CA4C1D068171EF67CF8A8AE719C2` | Chocomint onboarding render thành công trên Pixel 7 API 34. |
| `output-evidence/ui-rework-2026-07-20/emulator-onboarding-keyboard-final.png` | `A284A609FDF96E4BB2A906514F7F8C93C237669FEB4033223A852B3B0BED2DF8` | Field focus và nội dung cần nhập vẫn nhìn thấy đầy đủ khi IME mở. |

## Dependency review và giới hạn

- `flutter pub outdated` là read-only: 38 package có bản lock mới hơn và 3
  constraint cũ; không nâng dependency trong UI change control để tránh mở scope.
- Native Flutter mobile không có desktop breakpoint trong scope; bằng chứng
  responsive dùng các viewport mobile 360/390/412/430 theo roadmap.
- Day 34 Supabase/cloud migration không được claim bởi báo cáo UI này.
