# Day 29 - Health/Reminder/Notification Feature Test Plan

## Trạng thái và phạm vi

- Loại ngày: `TEST`.
- Kết quả: **PASS** ngày 17/07/2026.
- Phạm vi bị khóa ở các feature Day 27-28: Health Timeline/Add Health Event, Reminder Calendar và Notification Center.
- Không mở thêm feature người dùng. Các thay đổi source chỉ nhằm tăng khả năng kiểm thử, sửa lỗi API và ổn định regression.

## Nguồn yêu cầu

- Roadmap Day 29: `docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md`, dòng 333-343.
- Feature dependency: P1-12/P1-13 (Day 27), P1-14/P1-15 (Day 28).
- Impact/State anchors: selected pet, Health event list, next reminder, notification unread/read state và deep-link target.

## Mục tiêu kiểm thử

| Requirement | Mục tiêu | Mức |
|---|---|---|
| REQ-D29-001 | Đổi selected pet phải tải lại đúng Health timeline, không trộn dữ liệu giữa pet | P0 |
| REQ-D29-002 | Thêm Health event qua UI phải lưu vào API thật, xuất hiện lại trên timeline sau khi mở lại | P0 |
| REQ-D29-003 | Tạo reminder qua Calendar phải lưu bền vững và reminder đến hạn phải sinh notification | P0 |
| REQ-D29-004 | Snooze/done/read/read-all/dismiss/deep-link và cache invalidation phải giữ đúng state | P0/P1 |
| REQ-D29-005 | Loading/empty/error/offline, draft retention, responsive 390x844 và accessibility không regression | P1 |
| REQ-D29-006 | Full mobile/backend regression, static analysis, build/lint và production dependency audit đều xanh | P0 |

## Trình tự và stop condition

Thực thi theo roadmap: **Focused -> API integration -> module -> Android E2E journey**. Dừng sign-off nếu còn P0/P1 mở, dữ liệu selected pet bị lẫn, persistence chỉ được chứng minh bằng mock, hoặc full regression thất bại do thay đổi Day 29.

## Kết quả tổng hợp

- Focused Health/Reminder/Notification/visual/a11y checkpoint: **61/61 pass**; sau khi thêm selected-pet case, riêng Health timeline file **10/10 pass** và case này có trong full regression cuối.
- Android E2E Health persistence: **1/1 pass**.
- Android E2E Reminder -> Notification -> read-all persistence: **1/1 pass**.
- Full mobile: **259 pass, 1 intentional skip, 0 fail**; `flutter analyze`: **0 issue**.
- Full backend: **18 suites, 95/95 pass**; build/lint pass; production audit: **0 vulnerability**.
- Defect Day 29: tất cả đã đóng; **P0 mở = 0, P1 mở = 0**.
