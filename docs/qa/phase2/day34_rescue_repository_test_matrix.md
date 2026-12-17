# Day 34 - Rescue repository test matrix

Ngày chạy gần nhất: 2026-07-21  
Kết luận: **LOCAL VÀ SUPABASE CLOUD PASS**.

| Gate | Kết quả | Evidence |
|---|---|---|
| Prisma validate | PASS | `codex-rtk-safe-20260717-141621-ceb99d4f.filtered.txt` |
| Prisma native generate | PASS | `codex-rtk-safe-20260717-141627-898c8f9f.filtered.txt` |
| TypeScript build | PASS | `codex-rtk-safe-20260717-141752-1868dded.filtered.txt` |
| ESLint | PASS, 0 error | `codex-rtk-safe-20260717-141752-d776ae0b.filtered.txt` |
| Repository unit | PASS, 3/3 | `codex-rtk-safe-20260717-142009-017d8362.filtered.txt` |
| Repository integration trên PostgreSQL thật | PASS, 1/1 | `codex-rtk-safe-20260717-141831-1b9271ad.filtered.txt` |
| Focused integration coverage | PASS, 86.76% lines; Prisma repository 88.70% lines | `codex-rtk-safe-20260717-141831-1b9271ad.filtered.txt` |
| Full backend test | PASS, 19 suites/98 tests; 1 integration suite intentionally opt-in | `codex-rtk-safe-20260717-141752-667932e8.filtered.txt` |
| Full backend coverage | PASS, 81.30% lines | `codex-rtk-safe-20260717-141752-e1a09e2f.filtered.txt` |
| Production dependency audit | PASS, 0 vulnerability | `codex-rtk-safe-20260717-141752-30149c7a.filtered.txt` |
| Migration apply/idempotency/seed cleanup | PASS | `codex-rtk-safe-20260717-141025-0a4b57f7.filtered.txt` |
| Migration rollback/re-apply | PASS | `codex-rtk-safe-20260717-141102-8ac9342e.filtered.txt` |
| Read-only preflight trên target rỗng + apply + shared postflight | PASS | `codex-rtk-safe-20260717-142739-852bd949.filtered.txt` |
| Final canonical local preflight/postflight | PASS | `codex-rtk-safe-20260717-142758-b70f72b9.filtered.txt` |
| Fresh local apply/seed/cleanup/postflight | PASS | `codex-rtk-safe-20260721-092302-8ac169fc.raw.txt` |
| Fresh repository unit + DB integration | PASS, 4/4; 87.50% lines | `codex-rtk-safe-20260721-092350-35cae352.raw.txt` |
| Supabase cloud historical REST preflight | 6/6 target table `PGRST205/404` — migration absent trước apply | `output-evidence/day34/day34-cloud-rest-preflight-20260721.json` |
| Supabase cloud SQL preflight | PASS: dependencies/create đạt; target table/enum/index/policy/function = 0 | `output-evidence/day34/day34-cloud-schema-proof-20260721.json` |
| Supabase cloud apply/postflight | PASS: transactional, no seed; 6 tables/5 enums/6 RLS/6 policies/7 indexes, security metrics đạt | `output-evidence/day34/day34-cloud-schema-proof-20260721.json` |
| Supabase REST schema-cache postflight | PASS: 6/6 không còn `PGRST205`; base-table access bị chặn đúng chủ đích | `output-evidence/day34/day34-cloud-rest-postflight-20260721.json` |

Evidence files trên máy nằm trong `C:\Users\duongnx\.codex\output-evidence\day34\`. Integration test fail-closed: chỉ chạy khi `PAWMATE_RESCUE_DB_INTEGRATION=1`, và không cho phép remote database nếu chưa bật cờ xác nhận riêng.

## Contract scenarios đã chứng minh

- Owner tạo/đọc/cập nhật draft bằng optimistic version; user khác không đọc hoặc sửa được.
- Media phải thuộc owner, verified và đúng lifecycle trước khi attach/publish.
- Publish yêu cầu đủ trường bắt buộc và ít nhất một verified media.
- Exact location chỉ xuất hiện trong owner-scoped result; public case chỉ giữ approximate coordinates/radius.
- Comment bị chặn khi case đã `found`; status chỉ chuyển owner-scoped `missing -> found` và tạo event.
- Production repository là Prisma/PostgreSQL; không có in-memory fallback.
