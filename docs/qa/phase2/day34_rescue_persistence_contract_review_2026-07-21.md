# Day 34 — Rescue persistence contract review

Ngày review: 2026-07-21 (+07:00)

## Kết luận

Schema và repository Day 34 tương thích với Phase 2 contract hiện hành; không có
API breaking change vì Day 34 chưa thay endpoint/response. Patch đã được áp trên
đúng Supabase project ref, shared postflight và REST schema-cache probe PASS, nên
deployment gate Day 34 là `PASS`.

## Contract comparison

| Contract | Persistence mapping | Kết quả |
|---|---|---|
| `lostCase` required fields | case/owner/pet/species/lostAt/public location/status/version/timestamps nằm trong `RescueCase` | COMPATIBLE |
| `lostCase` optional fields | breed/color, age, identifying/behavior, media và comment count có cột/relation tương ứng | COMPATIBLE |
| Status `missing` / `found` | `RescueCaseStatus`; transition tạo `RescueStatusEvent` | COMPATIBLE |
| Private draft before publish | `RescueCaseDraft`, owner/version unique scope và publish transaction | COMPATIBLE |
| Exact vs public location | exact location ở owner-only table; public case chỉ giữ approximate point/radius | COMPATIBLE |
| Comment no location | `RescueComment` không có location; body 1–500 và media relation | COMPATIBLE |
| Owner-only publish/status/edit | repository nhận owner id, optimistic version và denial/not-found paths | COMPATIBLE |
| Media lifecycle | verified/attached invariant được kiểm tra trước publish | COMPATIBLE |

## Compatibility verdict

- Removed endpoint/field: none.
- New required API field: none ở Day 34.
- Auth/status/error envelope change: none ở Day 34.
- Database change: additive; không alter/drop Phase 1 table.
- Consumers: Day 35 read API và Day 36 write API phải giữ đúng field/auth/error
  shape đã khóa trong `phase2_route_data_contract.json`.

## Fresh evidence

- Prisma validate: PASS.
- Prisma native generate: PASS.
- Local apply/idempotency/seed/cleanup/postflight: PASS.
- Repository unit + PostgreSQL integration: 4/4 PASS; focused line coverage
  87.50%, Prisma repository 89.51%.
- Cloud SQL preflight: dependency/create đạt, target objects đều `0`; patch
  transactional được áp không seed và shared postflight đạt đủ 12 metrics.
- Cloud REST limit-0 postflight: 6/6 table không còn `PGRST205`; `401/42501`
  xác nhận base-table privilege hardening đang hoạt động; không đọc row data.

Raw logs:

- `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-091611-8f394acd.raw.txt`
- `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-092302-8ac169fc.raw.txt`
- `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-092315-a29faae0.raw.txt`
- `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-092347-28fb78ed.raw.txt`
- `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260721-092350-35cae352.raw.txt`
- `output-evidence/day34/day34-cloud-rest-preflight-20260721.json`
- `output-evidence/day34/day34-cloud-schema-proof-20260721.json`
- `output-evidence/day34/day34-cloud-rest-postflight-20260721.json`
