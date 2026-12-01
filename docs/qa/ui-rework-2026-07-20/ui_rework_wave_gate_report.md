# UI-CC-2026-07-20 — Báo cáo thực thi W0–W6

Ngày chốt: 2026-07-21 (+07:00)

## Kết luận

Change control `UI-CC-2026-07-20` đã thực thi xong theo
[kế hoạch rework](../../management/pawmate_ui_rework_execution_plan_2026-07-20.md).
Toàn bộ wave W0–W6 đạt gate; không còn lỗi UI mức P0/P1. Baseline Phase 1 hiện
dùng Chocomint v0.29 và responsive v0.30, giữ nguyên IA 5 tab và không thay đổi
scope backend Day 34.

## Kết quả theo wave

| Wave | Days | Kết quả chính | Gate |
|---|---|---|---|
| W0 | Revalidate Day 6 | Đã tạo rollback source 87 file, khóa manifest và Figma refs; không đụng backend Day 34. | PASS |
| W1 | Rework 9–10; revalidate 11–12 | Chocomint semantic tokens, Be Vietnam Pro, primitives, CTA compact, nav shell 70/active 68 và đúng Rescue shield. Focus/semantics/contrast/responsive tests xanh. | PASS |
| W2 | Rework 13–14; revalidate 15–16 | Onboarding/Login/Register/OTP dùng type, field và CTA contract mới; keyboard, validation, loading và session paths được retest. | PASS |
| W3 | Rework 18–19; revalidate 20–21 | Pet/Home/Profile được đồng bộ density và CTA. Card “Tìm nhà cho Golden” hiển thị đủ ảnh, tên, meta và hai action tại 360/412/430. | PASS |
| W4 | Rework 23–24; revalidate 25–26 | Map/List/Detail/Review đồng bộ; label filter/action không bị cắt, permission/map-unavailable/auth/error states được giữ. Vet focused suite 45/45. | PASS |
| W5 | Rework 27–28; revalidate 29–30 | Health/Reminder/Notification dùng Chocomint compact; clock được inject để golden ổn định; title/date/status không ellipsis ở 360. | PASS |
| W6 | Revalidate 31–33 | 44 golden master, 48/48 visual tests, 276 mobile tests pass + 1 intentional skip, runtime keyboard proof, backend/build/lint/audit và coverage gates đã chạy. | PASS |

## Kết quả theo phạm vi roadmap

### Phải rework

| Day | Kết quả |
|---:|---|
| 9 | PASS — token/color/type contract Chocomint được khóa bằng code và tests. |
| 10 | PASS — shared primitives, nav, compact CTA và visual harness được cập nhật. |
| 13 | PASS — P1-01 Onboarding và P1-02 Login được port. |
| 14 | PASS — P1-03 Register và P1-04 OTP được port. |
| 18 | PASS — P1-05 Pet List và P1-06 Pet Form được port. |
| 19 | PASS — P1-07 Home và P1-16 Profile được port; Golden card responsive đã sửa. |
| 23 | PASS — P1-08 Vet Map và P1-09 Vet List được port. |
| 24 | PASS — P1-10 Vet Detail và P1-11 Write Review được port. |
| 27 | PASS — P1-12 Health Timeline và P1-13 Add Health Event được port. |
| 28 | PASS — P1-14 Reminder và P1-15 Notification được port. |

### Phải revalidate

| Day | Kết quả |
|---:|---|
| 6 | PASS — baseline, rollback source và manifest đã xác minh. |
| 11–12 | PASS — foundation feature/fix/integration không regression. |
| 15–16 | PASS — auth feature/fix/integration không regression. |
| 20–21 | PASS — pet/home/profile tests và integration không regression. |
| 25–26 | PASS — vet tests và integration không regression. |
| 29–30 | PASS — health/reminder/notification tests và integration không regression. |
| 31 | PASS — responsive/visual/a11y ở 360/390/412/430; P0/P1 = 0. |
| 32 | PASS — full mobile/backend regression, coverage và dependency review. |
| 33 | PASS — retest và addendum G4 đã ký. |

### Không bị ảnh hưởng

Days 1, 2, 3, 4, 5, 7, 8, 17, 22 và 34 không bị sửa scope. Day 34 vẫn là
row `IN PROGRESS` duy nhất và phải tự đạt migration/cloud gate trước Day 35.

## Sai lệch đã phát hiện và đóng

1. Home 360 từng xếp hai main card dọc khiến card Golden bị che bởi bottom nav;
   breakpoint đã đổi để 360 giữ hai compact card cạnh nhau.
2. Health 360 từng cắt title/date/status; hero và vaccination card đã có layout
   compact, kèm assertions bảo vệ nội dung đầy đủ.
3. Golden Health từng flake do image cache; test hiện clear image/live-image
   cache trước mỗi pump và đã pass lặp lại.
4. Reminder/Notification từng phụ thuộc giờ hệ thống; màn hình nhận clock được
   inject để test/golden deterministic.
5. CTA dài từng tràn hoặc lệch; shared button/CTA bar hiện có compact variant,
   `FittedBox.scaleDown` và flex thích ứng dưới 480 px.

Evidence chi tiết nằm tại [manifest](ui_rework_evidence_manifest.md) và
[responsive visual review](responsive_visual_review.md).
