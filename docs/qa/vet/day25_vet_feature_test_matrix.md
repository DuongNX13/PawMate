# Day 25 - Vet Feature Traceable Test Matrix

Status values: `NOT RUN`, `PASS`, `FAIL`, `BLOCKED`, `SKIPPED-APPROVED`.

| Test ID | Priority | Type/layer | SRS item(s) | Impact ID(s) | State ID(s) | Test objective and deterministic proof | Status | Evidence | Defect |
|---|---|---|---|---|---|---|---|---|---|
| D25-VET-001 | P0 | Flutter journey/widget | P1-08/P1-09/P1-10/P1-11 | P1-IM-011/012/013/014 | ST-01/ST-02/ST-03/ST-04/ST-11/ST-12 | Map marker -> Vet Detail -> Write Review -> submit -> source Map; then reopen List and assert the Vet remains available. | PASS | `mobile/test/features/vets/day25_vet_feature_test.dart`, 1/1 | |
| D25-VET-002 | P0 | Flutter navigation | P1-09/P1-10 | P1-IM-013 | ST-02/ST-03 | Detail opened from Map and List returns to the exact source route via `returnTo`; no stale route is left behind. | PASS | `mobile/test/features/vets/vet_detail_navigation_test.dart`, 2/2; Day25 journey | |
| D25-VET-003 | P0 | Flutter/API contract | P1-10/P1-11 | P1-IM-013/014/015 | ST-11/ST-12/ST-16 | Auth token, rating/body validation, duplicate/error retention, successful review and review refresh are covered. | PASS | `mobile/test/features/vets/vet_screens_test.dart`; `backend/tests/review.routes.test.ts`, `backend/tests/vet.routes.test.ts`; focused backend 11/11 | |
| D25-VET-004 | P0 | Flutter resilience | P1-08/P1-09 | P1-IM-011/012 | ST-01/ST-02/ST-03/ST-15 | Permission denied, location timeout, API error and map-unavailable states keep the List/fallback path usable. | PASS | `mobile/test/features/vets/day25_vet_feature_test.dart`; `vet_map_screen_test.dart`; focused Vet suite | |
| D25-VET-005 | P1 | Flutter action/unit | P1-10 | P1-IM-013 | ST-03/ST-04 | Phone normalization rejects empty/invalid values; directions use platform-safe native then web fallback candidates. | PASS | `mobile/test/features/vets/vet_actions_test.dart`, 3/3 | |
| D25-VET-006 | P1 | Visual/responsive/a11y | P1-08/P1-09/P1-10/P1-11 | P1-IM-011/012/013/014 | ST-02/ST-03/ST-04 | 390x844 Map/List/Detail/Review baselines and compact large-text/keyboard checks have no overflow or CTA obstruction. | PASS | Day23 golden 5/5; Day24 golden 2/2; Vet focused+golden 47/47; full mobile | |
| D25-VET-007 | P1 | Contract/regression | All linked Vet requirements | All linked Vet impacts | All linked Vet states | Full mobile/backend suites, analyzer, backend build/lint and production dependency audit complete with zero failures. | PASS | Mobile 247 pass/1 intentional skip; backend 18 suites/95; analyze/build/lint/audit PASS | |

## Coverage gate

- Every `REQ-D25-001..005` maps to at least one row above.
- Critical Vet impacts P1-IM-011/012/013/014/015 have positive, negative and state-transition coverage.
- Live tile-server availability, live production API seed and iOS real-device parity remain explicit evidence limits; they are not silently treated as PASS.

