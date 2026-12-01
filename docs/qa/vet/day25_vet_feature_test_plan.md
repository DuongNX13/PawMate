# Day 25 - Vet Feature Test Plan

Status: `PASS`  
Execution date: `2026-07-16`  
Day type: `TEST`

## Scope summary

Day 25 tests the complete Vet journey for P1-08 Vet Finder Map, P1-09 Vet List, P1-10 Vet Detail and P1-11 Write Review. The test scope is Home/Vet entry -> Map/List -> Detail -> Call/Directions/Review, including negative API/location/map states, source-aware back state, visual/responsive and accessibility checks.

No product implementation or defect fix was performed on Day 25. The only new runtime artifact is a deterministic widget journey test; any failure would be recorded here and handed to Day 26.

## Locked sources

- Roadmap: `docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md`, Day 25 lines 285-295.
- Master plan: `docs/management/pawmate_v1_master_plan_v1_1_2026-07-13.md`, G3B Vet gate.
- Phase 1 SRS v1.0: `docs/product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx`.
- State/navigation/permission contract: `docs/architecture/pawmate_state_navigation_permission_v1.md`.
- Day 23 handoff: `docs/engineering/day23_vet_finder_map_list_status.md`.
- Day 24 handoff: `docs/engineering/day24_vet_detail_write_review_status.md`.

## Requirement inventory

| Requirement | Source | Atomic behavior | Testability |
|---|---|---|---|
| REQ-D25-001 | P1-08/P1-09 | Map/List load the shared dataset, preserve query/filter/selection and expose a usable fallback when permission, API or map rendering fails. | Testable now |
| REQ-D25-002 | P1-10 | Detail renders clinic media/info/services/rating, exposes safe call/directions CTAs and returns to the route that opened it. | Testable now |
| REQ-D25-003 | P1-11 | Authenticated review submit enforces rating/body rules, rejects duplicate/error responses without losing the sheet, and refreshes detail/list data after success. | Testable now |
| REQ-D25-004 | Navigation/State coverage | Back-state from Map and List remains deterministic; no stale source route or stale Vet selection is introduced. | Testable now |
| REQ-D25-005 | Roadmap Day 25 | P0/P1 cases have focused, visual, API and regression evidence; unexecuted platform evidence is explicit. | Testable now |

## Execution order

1. Run the deterministic Map -> Preview -> Detail -> Review -> back journey and permission/map fallback journey.
2. Run focused Vet widget/provider/action/navigation tests and Day 23/24 visual baselines.
3. Run backend Vet/review contract tests, then full mobile/backend regression, analyze, build, lint and production audit.
4. Triage every failure in the Day 25 defect ledger; do not fix product code during this TEST day.
5. Publish the matrix/report and recommend Day 26 G3B integration only when no P0/P1 product defect remains.

## Exit criteria

- Every P0/P1 row in the Day 25 matrix is `PASS`, `FAIL` or explicitly `BLOCKED` with evidence.
- No P0/P1 product defect is left untriaged.
- Source-aware back, external CTA safety, negative fallback states and review validation/refresh have deterministic proof.
- Full mobile and backend regression are green; analyzer, build, lint and production dependency audit have exact exit evidence.
- iOS/real-device parity and live map tile/API availability are not claimed beyond the recorded evidence.

## Execution result

- Day 25 deterministic journey/fallback: `2/2 PASS` (`mobile/test/features/vets/day25_vet_feature_test.dart`).
- Vet focused + Day 24 goldens: `47/47 PASS`.
- Full mobile regression: `247 PASS`, `1 intentional skip`, `0 fail`; `flutter analyze --no-pub`: `No issues found`.
- Backend full regression: `18 suites, 95/95 PASS`; build and lint PASS; `npm audit --omit=dev --audit-level=high`: `0 vulnerabilities`.
- No P0/P1 product defect found. Day 25 is ready for Day 26 G3B fix/verify/integration.

