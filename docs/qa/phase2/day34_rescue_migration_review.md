# Day 34 - Rescue migration review

Ngày review: 2026-07-21  
Phạm vi: Rescue persistence foundation  
Kết luận hiện tại: **LOCAL VÀ SUPABASE CLOUD PASS**.

## Change set

Migration chỉ bổ sung mới, không đổi hoặc xoá dữ liệu Phase 1:

- 5 enum: case status, contact preference, comment moderation, media purpose và media lifecycle.
- 6 bảng: draft, public case, private location, media asset, comment và status event.
- 7 index bắt buộc, gồm GIST trên vị trí công khai dạng `geography(Point,4326)`.
- Exact location nằm ở bảng owner-only riêng; bảng public không có địa chỉ chính xác hoặc số điện thoại.
- Comment chỉ có nội dung 1-500 ký tự và không có cột vị trí.
- Media bị giới hạn MIME, kích thước, lifecycle, entity binding và tối đa 5 vị trí đính kèm.

Nguồn:

- `backend/prisma/sql/day34_rescue_foundation_patch.sql`
- `backend/prisma/sql/day34_rescue_foundation_rollback.sql`
- `backend/prisma/sql/day34_rescue_seed.sql`
- `backend/prisma/sql/day34_rescue_cloud_preflight.sql`
- `backend/prisma/sql/day34_rescue_cloud_postflight.sql`
- `backend/prisma/schema.prisma`

## Safety review

| Kiểm tra | Kết quả |
|---|---|
| Additive / destructive | Additive; không drop/alter bảng Phase 1 |
| Transaction | Toàn bộ patch chạy trong một transaction |
| Existing rows | Các bảng Rescue mới; preflight local xác nhận không có dữ liệu trước rollback test |
| Constraints | 0 constraint invalid sau apply |
| RLS | 6/6 bảng bật RLS; 6 owner/authenticated read policies |
| Direct write | Không có write policy; write đi qua backend transaction |
| PostgREST exposure | 0 base-table privilege cho `anon`/`authenticated` sau patch |
| Exact/public location | Tách vật lý; public coordinates làm tròn và bảng public có 0 cột nhạy cảm |
| Rollback | Script riêng, đã thực thi thật trên local khi 0 Rescue rows rồi re-apply PASS |
| Seed | Chỉ cho local development; đã verify rồi cleanup; tuyệt đối không chạy trên cloud |
| Cloud preflight | Read-only; kiểm tra PostGIS, Phase 1 dependencies, quyền CREATE và phát hiện partial target schema trước write |
| Cloud postflight | Một SQL source dùng chung bởi proof runner và SQL Editor, tránh drift metric |

## Local proof

`output-evidence/day34/day34-local-schema-proof.json` ghi nhận:

- 6 tables, 5 enums, 6 RLS-enabled tables, 6 policies.
- 7 required indexes, generated geography column và 0 invalid constraint.
- 0 public sensitive column, 3 private-location columns, 0 comment-location column.
- 0 PostgREST base-table privilege.
- Seed tạo đủ case/private/media/comment/status event, exact và public location khác nhau; sau đó cleanup.

Raw evidence:

- Apply đầu tiên: `C:\Users\duongnx\.codex\output-evidence\day34\codex-rtk-safe-20260717-140150-cadac24e.filtered.txt`
- Apply/idempotency/seed proof: `C:\Users\duongnx\.codex\output-evidence\day34\codex-rtk-safe-20260717-141025-0a4b57f7.filtered.txt`
- Rollback thật, re-apply và proof: `C:\Users\duongnx\.codex\output-evidence\day34\codex-rtk-safe-20260717-141102-8ac9342e.filtered.txt`
- Empty-target preflight, apply và postflight: `C:\Users\duongnx\.codex\output-evidence\day34\codex-rtk-safe-20260717-142739-852bd949.filtered.txt`
- Final canonical verify: `C:\Users\duongnx\.codex\output-evidence\day34\codex-rtk-safe-20260717-142758-b70f72b9.filtered.txt`

## Cloud gate

Project đích là Supabase production ref `qeoowayxfqyhfcgnrfnv`. Ngày 21-07-2026,
SQL Editor đã được điều khiển qua `browser-use` trên phiên đăng nhập thật và chạy
đúng thứ tự preflight → patch transactional không seed → shared postflight.

- Preflight: PostGIS/Phase 1/UUID/PetSpecies/quyền CREATE đều đạt; toàn bộ target
  table/enum/index/policy/function bằng `0`, nên không có partial schema.
- Apply: source SHA-256
  `a237b65e44ed315e1b1f3ee60d0d9ec4fe1b5bb94f46daccdf8b0230e34db947`;
  SQL Editor trả `Success. No rows returned`; không chạy seed.
- Postflight: 6 tables, 5 enums, 6 RLS, 6 policies, 7 required indexes,
  0 invalid constraint, `ALWAYS:geography`, 0 public-sensitive column và
  0 PostgREST base-table privilege.
- REST `limit=0`: auth settings `200`; 6/6 table không còn `PGRST205`.
  `401/42501` là expected security result vì `anon`/`authenticated` không có
  base-table privilege.

Cloud gate và Day 34: **PASS**.

Evidence:

- `output-evidence/day34/day34-cloud-rest-preflight-20260721.json`
- `output-evidence/day34/day34-cloud-schema-proof-20260721.json`
- `output-evidence/day34/day34-cloud-rest-postflight-20260721.json`
