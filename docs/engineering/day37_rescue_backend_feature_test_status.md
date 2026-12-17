# Day 37 - Rescue backend clean-chain feature test status

- Ngày chạy: 2026-07-22
- Scope: TEST-only; không sửa `backend/src/**`, `backend/prisma/**` hoặc cloud database
- Verdict: **COMPLETE_WITH_DEFECTS**
- Evidence run chuẩn: [`output-evidence/day37/final-20260722-1510`](../../output-evidence/day37/final-20260722-1510)
- Manifest: [`manifest.json`](../../output-evidence/day37/final-20260722-1510/manifest.json)

## Safety boundary

Runner [`day37-rescue-clean-chain-proof.cjs`](../../backend/scripts/day37-rescue-clean-chain-proof.cjs) chỉ nhận source local `127.0.0.1:5432/pawmate`. Source được dùng bằng `pg_dump --schema-only` và các truy vấn fingerprint/postflight với `PGOPTIONS=-c default_transaction_read_only=on`; runner đã chứng minh `default_transaction_read_only=on`.

Mọi DDL/test chạy trên database tạm có tên `pawmate_day37_*`. Runner kiểm tra prefix, khôi phục schema vào database tạm, luôn `DROP DATABASE ... WITH (FORCE)` trong `finally`, và manifest xác nhận:

- source writes: `false`;
- remote writes: `false`;
- source fingerprint trước/sau: không đổi;
- disposable database: đã drop;
- evidence secret scan: `PASS`.

Không có thao tác Supabase cloud trong Day 37 này.

## Execution sequence

1. Đọc fingerprint và postflight hiện hành từ local `pawmate`.
2. Dump schema-only vào evidence, tạo database tạm từ `template0`, restore schema.
3. Rollback Day 36 → Day 35 → Day 34 trên database tạm.
4. Assert Phase 1 baseline và zero toàn bộ Rescue tables/enums/indexes/functions.
5. Apply Day 34 → Day 35 → Day 36; mỗi patch được apply lần thứ hai để chứng minh idempotency; chạy shared postflight sau từng bước.
6. Chạy 3 suite PostgreSQL Rescue lần đầu.
7. Rollback lại theo thứ tự ngược, assert zero lần hai.
8. Reapply chain một lần nữa và chạy full backend coverage.
9. Chạy lint, TypeScript build, Prisma validate và dependency audit.
10. Drop database tạm và fingerprint source lần cuối.

## Gate results

| Gate | Kết quả | Evidence |
|---|---:|---|
| D34/D35/D36 current SQL hashes | PASS | `manifest.json` `sourceFiles` |
| Clean clone + rollback D36→D35→D34 | PASS | `18-cycle1-zero-audit.log` |
| Zero assertion sau test cycle | PASS | `38-cycle2-zero-audit.log` |
| D34/D35/D36 apply + idempotency + postflight | PASS | cycle 1 logs, 6/6/12 schema/index metrics |
| Focused PostgreSQL integration | PASS: 3 suites / 8 tests | `34-cycle1-focused-db-tests.log` |
| Full backend suite trên reapply DB | PASS: 31 suites / 220 tests | `48-cycle2-full-backend-coverage.log` |
| Coverage | PASS theo ngưỡng đề xuất | lines 85.34%, statements 85.25%, functions 89.53%, branches 69.65% |
| ESLint | PASS | `49-static-lint.log` |
| TypeScript build | PASS | `50-static-build.log` |
| Prisma schema validation | PASS | `51-static-prisma-validate.log` |
| Source read-only/fingerprint | PASS | `source-read-only-enforcement.log`, `source-fingerprint-*` |
| Evidence redaction | PASS | manifest `redactionStatus` |
| Production dependency audit | **FAIL** | `52-dependency-audit-high.log` |

## Defect and DoD decision

Có một defect P1: `npm audit --omit=dev --audit-level=high` phát hiện `fast-uri` 3.0.0–3.1.3 với hai advisory mức high (`GHSA-4c8g-83qw-93j6`, `GHSA-v2hh-gcrm-f6hx`). `npm audit` nêu có bản sửa, nhưng Day 37 không được tự ý chạy `npm audit fix` vì việc đó sẽ thay đổi dependency/lockfile ngoài TEST-only scope.

Vì vậy:

- Migration, rollback, DB/API behavior và static code gates của Day 37: **PASS**.
- Definition of Done toàn Day 37: **chưa PASS**, verdict là `COMPLETE_WITH_DEFECTS`.
- Day 38 phải xử lý dependency hoặc có security-owner exception có thời hạn trước G5A.
- Không được claim Supabase cloud parity từ bằng chứng này.
- Không reopen Day 34–36; defect thuộc Day 38/dependency owner.

## Repro command

```powershell
node backend/scripts/day37-rescue-clean-chain-proof.cjs `
  --evidence-dir=output-evidence/day37/final-20260722-1510
```

Commit được ghi trong manifest: `4910aa0e9b811b05361650c8d3ea193ca70a0b7d`. Worktree dirty baseline được bảo toàn; runner chỉ thêm test script và evidence trong Day 37 allowlist.

