# Day 34 - Rescue persistence foundation status

Ngày cập nhật: 2026-07-21  
Loại ngày: BUILD  
Trạng thái: **PASS - LOCAL VÀ SUPABASE CLOUD**.

Day 34 đã triển khai persistence thật cho Rescue theo đúng scope roadmap: schema/models/relations/indexes, additive migration, rollback, local-only seed, repository interface và Prisma repository. P0 = 0, P1 = 0. Patch cùng hash đã verify local được áp trên đúng Supabase production ref `qeoowayxfqyhfcgnrfnv`, không chạy seed; SQL postflight và REST schema-cache probe đều PASS.

## Delivered

- Prisma models: `RescueCaseDraft`, `RescueCase`, `RescueCasePrivateLocation`, `MediaAsset`, `RescueComment`, `RescueStatusEvent`.
- Additive SQL migration có constraints, indexes, RLS và privilege hardening.
- Destructive rollback tách riêng, chỉ dùng sau khi xác nhận không có Rescue data.
- Deterministic seed chỉ cho local, có verify và cleanup.
- Read-only cloud preflight và shared postflight SQL; proof runner fail-closed trước write nếu dependency thiếu hoặc target schema chỉ tồn tại một phần.
- `RescueRepository` contract và `PrismaRescueRepository` transaction thật; không có in-memory production path.
- Owner/version isolation, verified-media publish invariant, exact/public location separation, closed-case write protection và status event history.

## Verification

| Gate | Kết quả |
|---|---|
| Prisma validate / native generate | PASS / PASS |
| Local migration apply / idempotency / rollback / re-apply | PASS / PASS / PASS / PASS |
| Empty-target preflight / apply / shared postflight | PASS / PASS / PASS |
| Local schema/security proof | PASS: 6 tables, 5 enums, 6 RLS, 6 policies, 7 indexes, 0 invalid constraint, 0 public sensitive column |
| Repository unit / real PostgreSQL integration | PASS 3/3 / PASS 1/1 |
| Focused integration coverage | 86.76% lines; Prisma repository 88.70% lines |
| Full backend test / coverage | PASS 19 suites, 98 tests / 81.30% lines |
| Build / lint / production audit | PASS / PASS / 0 vulnerability |
| Fresh local proof 21-07-2026 | PASS: Prisma validate/generate, apply/idempotency/seed cleanup, repository unit + real-DB integration 4/4, focused 87.50% lines |
| Supabase cloud read-only preflight | PASS: đúng project/ref, PostGIS/Phase 1/UUID/enum/quyền CREATE đạt; target table/enum/index/policy/function đều `0`, không có partial schema |
| Supabase cloud migration/postflight | PASS: patch transactional qua SQL Editor, không seed; 6 tables, 5 enums, 6 RLS, 6 policies, 7 indexes, 0 invalid constraint, generated geography, 0 public-sensitive/base-table privilege |
| Supabase REST schema-cache postflight | PASS: auth settings `200`; 6/6 table không còn `PGRST205`; `401/42501` là expected do đã revoke base-table privilege khỏi `anon`/`authenticated` |

## DoD assessment

- `Không dùng in-memory production path`: **PASS**.
- `Constraints khớp contract`: **PASS trên local và Supabase cloud** qua shared postflight và real-DB integration.
- Migration evidence ở environment đích: **PASS**; đúng project ref, exact source hashes và screenshots/result metrics đã lưu.

Day 34 đủ DoD và được sign-off `PASS`. Day 35 có thể mở theo dependency roadmap.

Artifacts:

- [Migration review](../qa/phase2/day34_rescue_migration_review.md)
- [Repository test matrix](../qa/phase2/day34_rescue_repository_test_matrix.md)
- [Persistence contract review](../qa/phase2/day34_rescue_persistence_contract_review_2026-07-21.md)
- [Local schema proof](../../output-evidence/day34/day34-local-schema-proof.json)
- [Cloud REST preflight](../../output-evidence/day34/day34-cloud-rest-preflight-20260721.json)
- [Cloud schema proof](../../output-evidence/day34/day34-cloud-schema-proof-20260721.json)
- [Cloud REST postflight](../../output-evidence/day34/day34-cloud-rest-postflight-20260721.json)
