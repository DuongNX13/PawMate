# Day 27 - Health Timeline/Add Event Traceable Matrix

Status values: `NOT RUN`, `PASS`, `FAIL`, `BLOCKED`, `SKIPPED-APPROVED`.

| Test ID | Priority | Type/layer | SRS item(s) | Impact ID(s) | State ID(s) | Test objective and deterministic proof | Status | Evidence | Defect |
|---|---|---|---|---|---|---|---|---|---|
| D27-HLT-001 | P0 | Flutter widget/provider | P1-12 | P1-IM-017/018 | ST-01/ST-02/ST-03/ST-04 | Selected pet timeline covers loading, empty, auth error/retry, reminder hero and bottom-nav reachability. | PASS | `mobile/test/features/health/health_timeline_screen_test.dart`, focused suite | |
| D27-HLT-002 | P0 | Flutter widget/state | P1-12 | P1-IM-017 | ST-02/ST-03 | Same-day records render under one date group, newest time first, and filter chips request only the selected event type. | PASS | Day27 health test; `health_record_list_provider` path | |
| D27-HLT-003 | P0 | Flutter form/widget | P1-13 | P1-IM-018/019 | ST-11/ST-12 | Pet/type/date/time/clinic/notes fields compose the owner-scoped create payload; route carries selected `petId`. | PASS | Existing P1-13 test + Day27 draft/time test | |
| D27-HLT-004 | P0 | Flutter cross-screen | P1-13 | P1-IM-019 | ST-11/ST-12 | Successful create invalidates unfiltered/type-filtered timeline and reminder providers, then returns to `/health` with the new event visible. | PASS | `health_timeline_screen_test.dart` create journey, fake API records and invalidation | |
| D27-HLT-005 | P0 | Flutter resilience/a11y | P1-13 | P1-IM-018/019 | ST-03/ST-11/ST-12/ST-15 | Network failure keeps clinic/note/time draft and error visible; no-pet disables save; keyboard/long-form viewport has no overflow. | PASS | Day27 tests; existing keyboard test; `expectNoFlutterOverflow` | |
| D27-HLT-006 | P0 | API/backend/schema | P1-13 | P1-IM-019 | ST-11/ST-12 | Owner-only health CRUD rejects invalid type/date/time, persists optional `time`, preserves filtering/order and soft-delete behavior. | PASS | `backend/tests/pet.routes.test.ts`, 5/5; full backend 95/95; local schema proof | |
| D27-HLT-007 | P1 | Visual/responsive | P1-12/P1-13 | P1-IM-017/018/019 | ST-02/ST-03/ST-11 | 390x844 timeline and add-event baselines plus 320px keyboard/long-form checks show stable tokens, title/date fit, CTA and nav spacing. | PASS | `mobile/test/visual/day27_health_timeline_event_golden_test.dart`, 2/2; focused 11/11 | |
| D27-HLT-008 | P1 | Contract/regression | All linked Health requirements | All linked impacts | All linked states | Full mobile/backend, analyzer, Prisma validation, build/lint/audit, OpenAPI parse and migration proof are green. | PASS | Mobile 252/1 skip; backend 18/95; all quality gates PASS | |

## Coverage gate

- Every `REQ-D27-001..006` maps to at least one row.
- The two Day27 product findings (grouping, time persistence) were fixed and retested in the same BUILD day.
- Local PostgreSQL and production Supabase schemas are both applied and verified. Cloud proof covers the production project identity, 6-row RLS-enabled backup, `varchar(5)` nullable column, validated format constraint, preserved row count, invalid-value rejection and REST visibility.
