# Day 27 - Health Timeline/Add Event Defect Ledger

Status: `CLOSED - NO OPEN PRODUCT DEFECT`

Day 27 began with three product gaps against the roadmap/SRS. All were fixed and retested before sign-off.

| Defect ID | Severity | Requirement/test | Finding | Fix | Retest evidence | Status |
|---|---|---|---|---|---|---|
| PROD-D27-001 | P1 | REQ-D27-001 / D27-HLT-002 | Timeline rendered cards independently and had no same-day grouping/order proof. | Added stable date groups, newest-first sort and semantic date headers while preserving the existing rail/cards. | Day27 health widget test; focused 11/11; Day27 golden | RESOLVED |
| PROD-D27-002 | P1 | REQ-D27-003/004 / D27-HLT-003/006 | Form collected `Giờ` but payload/backend/database discarded it; SRS requires date/time for downstream use. | Added optional validated `time`, Prisma `event_time` nullable column, forward-safe SQL patch, mobile serialization/display and OpenAPI note. | Backend pet route 5/5; schema proof; full backend 95/95; mobile time assertion | RESOLVED |
| PROD-D27-003 | P1 | REQ-D27-006 / D27-HLT-007 | Add-event title and date field clipped at 390px. | Reduced header to responsive headline scale with two-line allowance and tightened picker density. | Day27 390x844 golden; full mobile 252/1 skip; analyze 0 | RESOLVED |
| ENV-D27-001 | P2 / environment | Prisma generate | An orphaned PawMate Day14 proof process (PID 35464) held `query_engine-windows.dll.node`, causing `EPERM` during normal generate. | Stopped only the verified stale proof process, then native `npx prisma generate` passed. Added `npm run prisma:generate`, which auto-cleans only stale PawMate proof holders and fails clearly for active holders; `--no-engine` is no longer required. | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-092823-b1eda420.filtered.txt`; `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260717-094027-d2aa65ae.filtered.txt` | RESOLVED / non-product |
| ENV-D27-002 | P1 / release environment | Supabase cloud migration | The configured Supabase project was paused, so its API host returned NXDOMAIN and no cloud DDL could initially be claimed. | Reopened `DuongNX13's Project`, verified the production ref/role/DNS, created an RLS-enabled 6-row backup, applied the additive patch in a transaction, then proved the column, validated constraint, row preservation, invalid-value rejection and REST schema visibility. | `output-evidence/day27/cloud/day27-supabase-cloud-migration-20260717.md`; historical preflight: `output-evidence/day27/cloud/day27-cloud-preflight-20260717.md` | RESOLVED / cloud PASS |

Rollback note for `event_time`: the SQL patch is additive and nullable. If a deployment must be reversed, drop the named check constraint first and then the nullable column; this intentionally discards only the newly introduced optional time values and requires the normal database backup/approval path.
