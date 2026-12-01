# Day 32 - Ma trận full regression Phase 1

Ngày kiểm thử: 2026-07-17  
Phạm vi: 16 màn `P1-01..P1-16`, 22 impact `P1-IM-001..022`, các fallback/state liên quan.  
Kết luận: 22/22 impact đã được thực thi và đối chiếu. Hành vi sản phẩm PASS; còn một lỗi harness P1 `D32-HARNESS-001` phải đóng ở Day 33 trước G4.

## Impact trace

| Impact | Pri | Kỳ vọng chính | Kết quả thực tế Day 32 | Bằng chứng chính | Kết quả |
|---|---:|---|---|---|---|
| P1-IM-001 | P1 | Onboarding lưu draft và đi Login/Register | Draft, validation và điều hướng đúng | `test/widget_test.dart`, full mobile | PASS |
| P1-IM-002 | P0 | Login thành công mở Home | API login và route/auth widget PASS; harness Day 21 thiếu inject session sau API login | auth tests, backend auth tests, `D32-HARNESS-001` | PASS sản phẩm / harness OPEN |
| P1-IM-003 | P2 | Login mở Register | Điều hướng guest đúng | auth widget suite | PASS |
| P1-IM-004 | P0 | Register mở OTP, account chưa active sớm | Validation, pending registration và route OTP đúng | register/OTP widget + backend auth | PASS |
| P1-IM-005 | P0 | OTP hợp lệ tạo session và mở Home | Verify/persist/redirect đúng | OTP widget + backend auth | PASS |
| P1-IM-006 | P1 | Resend OTP có expiry/rate-limit | Resend, cooldown, expired/error state đúng | OTP focused tests | PASS |
| P1-IM-007 | P0 | Home pet card mở pet detail/list | Android Day 20 đi Home -> detail/list đúng | Day 20 Android E2E + pet navigation tests | PASS |
| P1-IM-008 | P0 | Home mở Pet Form | Route/create state đúng | Day 20 Android E2E + navigation tests | PASS |
| P1-IM-009 | P1 | Pet List mở Pet Form | Route và back/returnTo đúng | Day 20 Android E2E | PASS |
| P1-IM-010 | P0 | Save pet cập nhật List/Home/Profile | Dữ liệu backend xuất hiện ở cả ba consumer | Day 20 Android E2E | PASS |
| P1-IM-011 | P0 | Home mở Vet Finder/Detail | Route, loading/error và clinic data đúng | vet widget suite | PASS |
| P1-IM-012 | P0 | Map search/filter/marker mở List/Detail | Map và List chạy trên emulator, không exception | Day 23 Android 2/2 | PASS |
| P1-IM-013 | P0 | Vet List card mở Detail | Selection/detail và back navigation đúng | vet widget/navigation suite | PASS |
| P1-IM-014 | P1 | Gọi ngay chỉ bật khi có phone | Phone capability/fallback đúng | vet detail focused tests | PASS |
| P1-IM-015 | P1 | Chỉ đường cần location/address hợp lệ | Map intent/fallback đúng | vet detail focused tests | PASS |
| P1-IM-016 | P1 | Viết review tuân auth/duplicate rule | Create và duplicate error giữ sheet ổn định | review widget + backend tests | PASS |
| P1-IM-017 | P0 | Home mở Health/Reminder theo selected pet | Selected-pet và navigation đúng | health/reminder widget suites | PASS |
| P1-IM-018 | P0 | Timeline mở Add Health Event | Pet context, form, back và error state đúng | health focused tests | PASS |
| P1-IM-019 | P0 | Save event tồn tại sau reopen | PostgreSQL-backed Android persistence PASS 1/1 | Health Android E2E | PASS |
| P1-IM-020 | P1 | Bell/push mở Notification Center | Unread/read/read-all và offline-safe route đúng | notification widget + reminder Android E2E | PASS |
| P1-IM-021 | P0 | Notification mở target và vẫn check quyền | Deep-link/read marker/fallback đúng | notification widget + backend tests | PASS |
| P1-IM-022 | P1 | Bottom nav mở Profile | Account/pet summary đồng bộ; Day 20 Android PASS | Day 20 Android E2E; `D32-HARNESS-001` chỉ thuộc harness Day 21 | PASS sản phẩm / harness OPEN |

## State/fallback coverage

| Nhóm state | Phạm vi | Kết quả |
|---|---|---|
| ST-01..05 | loading, empty, error, offline/retry, data list | PASS qua full mobile và focused module suites |
| ST-06, ST-23 | location/map/dial/directions và permission fallback | PASS qua Vet widget + Android Map/List |
| ST-07..10 | auth validation, invalid credentials, pending/OTP | PASS qua auth widget + backend suites |
| ST-11..12 | save success/failure và persistence | PASS qua Pet, Health, Reminder Android E2E |
| ST-17..18 | OTP resend/expiry/rate-limit | PASS qua OTP focused tests |
| ST-19..20 | media selection/failure | PASS qua pet/profile widget states; không claim upload cloud ngoài scope Phase 1 |
| ST-21..22 | notification/review status transition và success state | PASS qua notification/review/backend suites |

## Evidence index

- Full mobile 259 pass, 1 intentional skip: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124819-82dd79ae.filtered.txt`.
- Mobile coverage 79.55% lines: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125958-71db2b17.filtered.txt`.
- Flutter analyze 0 issue: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124930-7676feb5.filtered.txt`.
- Backend 18 suites/95 tests: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124843-ce1d4f68.filtered.txt`.
- Backend coverage 84.75% statements, 84.59% lines: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125958-f8c4d88d.filtered.txt`.
- Backend build/lint/Prisma/prod audit: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124930-8d9bc79e.filtered.txt`, `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124930-ad481647.filtered.txt`, `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124930-fc941c1b.filtered.txt`, `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-124930-6a9d0e19.filtered.txt`.
- Day 20 Pet/Home/Profile Android PASS 1/1: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-130226-1536da60.filtered.txt`.
- Day 23 Vet Map/List Android PASS 2/2: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125644-d5f6aca5.filtered.txt`.
- Health persistence Android PASS 1/1: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125713-0784a2b1.filtered.txt`.
- Reminder -> Notification Android PASS 1/1: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125821-ba93c0e6.filtered.txt`.
- Day 21 harness reproduction: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125437-b5aa78e9.filtered.txt`.
- APK build PASS: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-130059-56f96088.filtered.txt`.

Build identity: Git HEAD `4910aa0e9b811b05361650c8d3ea193ca70a0b7d`; worktree có thay đổi đang phát triển nên HEAD không được diễn giải là clean build. APK debug SHA-256 `485506A8D1AAA8C8048336B191D17E3E487817BB83EB4278A0A68B7CCF066F03`.
