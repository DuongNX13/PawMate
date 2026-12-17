# Day 27 - Health Timeline/Add Health Event Status

Status: `PASS`

Execution date: `2026-07-16`; cloud closure: `2026-07-17`

Scope: P1-12 Health Timeline, P1-13 Add Health Event

## Verdict

Day 27 passes. The roadmap gaps found at the start of the BUILD day were resolved: timeline records are grouped by day and sorted by event time; the selected time now survives mobile/API/database boundaries; the add-event title/date layout is readable at 390px; and network failure retains the draft. No open P0/P1 product defect remains.

## Implementation and contract changes

- `mobile/lib/features/health/presentation/health_timeline_screen.dart`: date grouping, deterministic newest-first ordering, semantic date headers and date/time display.
- `mobile/lib/features/health/presentation/add_health_event_screen.dart`: sends the selected `HH:mm`; responsive header/picker density keeps long labels visible.
- `mobile/lib/features/health/domain/health_record.dart`: parses/serializes optional `time` and uses it for ordering.
- `backend/src/services/health/health-record-service.ts`: validates optional `time` as `HH:mm` and returns it.
- `backend/src/repositories/prisma-health-record-store.ts`, `backend/prisma/schema.prisma`: maps nullable `event_time`.
- `backend/prisma/sql/day27_health_event_time_patch.sql`: idempotent nullable column + validated format constraint; rollback path is documented in the defect ledger.
- `docs/architecture/openapi.phase1.yaml` and `docs/architecture/erd.md`: additive time contract/schema note.

## Gate evidence

| Gate | Result |
|---|---|
| Focused Health widget + golden | 11/11 PASS; 2 goldens at 390x844 |
| Full mobile | 252 PASS, 1 intentional skip, 0 fail |
| Flutter analyze | No issues found |
| Backend targeted health route | 5/5 PASS |
| Full backend | 18 suites, 95/95 PASS |
| Backend build/lint | PASS |
| Production dependency audit | 0 vulnerabilities |
| Prisma schema | `npm run prisma:validate` PASS |
| Prisma native client generation | `npx prisma generate` PASS after verified stale proof PID cleanup; `npm run prisma:generate` now guards active DLL holders |
| Local DB migration | `npm run db:day27:health-time-proof -- --verify-only` PASS; column and constraint verified |
| Supabase cloud migration | PASS on `DuongNX13's Project` (`qeoowayxfqyhfcgnrfnv`): preflight 6 rows, RLS-enabled 6-row backup, migration applied as `postgres`, column/validated constraint/data postflight PASS, REST schema proof `200` |
| API contract | OpenAPI YAML parsed; optional `time` additive, no required-field/status/auth change |
| Diff hygiene | `git diff --check` exit 0; only normal line-ending warnings |

## Deployment order and limits

The nullable patch is now applied and verified on both local PostgreSQL and the production Supabase project. Older clients remain compatible because `time` is optional and ignored by old readers. Before the cloud change, `public.health_records` was copied to the RLS-enabled table `pawmate_migration_backups.health_records_pre_day27_20260717_030615`; source and backup both contain 6 rows. Full cloud evidence and rollback details are recorded in `output-evidence/day27/cloud/day27-supabase-cloud-migration-20260717.md`.

## Next step

Day 27 is signed off. The roadmap may advance to Day 28 P1-14 Reminder Calendar/P1-15 Notification Center, with the new health-event invalidation contract retained as an integration dependency.
