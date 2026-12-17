# Day 59 — Preferences/privacy backend và cross-impact

Trạng thái: `PASS`  
Ngày: 2026-07-29

## Delivered

- Prisma + PostgreSQL schema cho notification preferences và privacy defaults,
  safe defaults, optimistic versioning, check constraints, trigger, FK và
  deny-by-default RLS.
- Bốn owner-only endpoint đúng locked API contract.
- Notification category/quiet-hours rule và privacy resolver cho
  `rescue_create`, `rescue_comment`, `adoption_chat`.
- Mobile Dio source + account-scoped Riverpod providers, save failure giữ
  `lastSuccessful` để recovery.
- Forward SQL có preflight/patch/postflight/seed và rollback fail-closed.

## Verification

| Gate | Kết quả |
|---|---|
| Backend focused | 20/20 PASS |
| Mobile focused | 5/5 PASS |
| Backend full | 343 pass / 8 configured skips / 0 fail |
| Mobile full | 617 pass / 1 intentional skip / 0 fail |
| Backend preference service coverage | 94.11% lines / 82.60% branches |
| API compatibility | 4/4 PASS |
| Prisma validate / TS build / lint / production audit | PASS / PASS / PASS / 0 vulnerabilities |
| Flutter analyze | 0 issues |
| Supabase cloud | preflight, patch, postflight, transactional rollback smoke PASS |
| Evidence manifest | 34 inputs / active writers 0 / mismatches 0 / revalidation PASS |

Supabase postflight ghi nhận hai bảng tồn tại, constraints/triggers/RLS đầy đủ
và row count `0/0`. Smoke tạo defaults và tăng version trong transaction rồi
`ROLLBACK`, nên không để lại test data.

## Known non-blocking

- `DATABASE_URL` local trỏ `localhost:5432/pawmate` nhưng không có listener;
  cloud project `qeoowayxfqyhfcgnrfnv` là bằng chứng persistence authoritative.
- Tám backend skips là Rescue PostgreSQL opt-in đã biết; một mobile skip và
  small-viewport tap warning là baseline ngoài Day 59.
- Hosted iOS vẫn thuộc G4C, không được claim trong Windows lane.

Day 60 được mở.
