# Day 20 - Pet/Home/Profile Feature Test Plan

Status: `PASS`  
Execution date: `2026-07-16`  
Day type: `TEST`

## Scope summary

Day 20 independently tests P1-05 Pet List, P1-06 Pet Form, P1-07 Home Screen and P1-16 Profile. The scope includes pet CRUD, owner isolation, selected-pet state, cross-screen refresh, navigation/back, loading/empty/error/offline/media failure, visual viewports and the Android journey `Pet List -> Pet Form -> Home -> Profile`.

No feature implementation or Day 21 defect fix is allowed in this execution. A discovered product defect is recorded with severity, reproduction, SRS/Impact/State trace and evidence, then handed to Day 21.

## Locked sources

- Roadmap: `docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md`, Day 20 lines 225-235.
- Master plan: `docs/management/pawmate_v1_master_plan_v1_1_2026-07-13.md`.
- Phase 1 SRS v1.0: `docs/product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx`.
- Phase 1 SRS SHA-256: `51F155D33E557999FB623B359E4F8247CE1B4393BDA1B3BB6CBC58D715258555`.
- SRS sheets: `05_Pet_List`, `06_Pet_Form`, `07_Home_Screen`, `16_Profile`, `State_Coverage`, `Impact_Matrix`.
- State/navigation/permission contract: `docs/architecture/pawmate_state_navigation_permission_v1.md`.
- Pet data contract: `docs/architecture/pet_profile_data_contract.md`.
- Day 18 handoff: `docs/engineering/day18_p1_05_p1_06_status.md`.
- Day 19 handoff: `docs/engineering/day19_p1_07_p1_16_status.md`.
- Figma remains read-only; Day 18/19 golden baselines are the regression proof for this test day.

## Requirement inventory

| Requirement | Source | Atomic behavior | Testability |
|---|---|---|---|
| REQ-D20-001 | P1-05 items 1-8 | An authenticated owner can load only their pets, open a pet, search/filter, open add flow and recover from loading/error/empty states. | Testable now |
| REQ-D20-002 | P1-06 items 1-10 | The owner can create/edit a valid pet; required and boundary rules block invalid submit; back/network/media failure preserves the draft. | Testable now |
| REQ-D20-003 | P1-IM-007 | Tapping a Home/Profile pet updates `selected_pet` before downstream navigation. | Testable now |
| REQ-D20-004 | P1-IM-008/009/010 | Saving a pet refreshes Pet List, Home carousel and Profile pet summary with the backend-owned ID. | Testable now |
| REQ-D20-005 | P1-07 items 1-9 | Home renders account/pet/reminder data and canonical Pet/Health/Vet/Rescue/Adoption navigation without app-shell drift. | Testable now; Phase 2 targets remain explicit route shells |
| REQ-D20-006 | P1-16 items 1-9 | Profile renders the current account and pet summary, uses owner-only routes/actions and keeps Profile active in the shared shell. | Testable now; Settings/Privacy persistence is out of scope |
| REQ-D20-007 | State Coverage | ST-01/02/03/04/11/12/15/16/24 have measurable fallback or recovery behavior without losing valid state. | Testable now; ST-15 platform permission is representative only in this module day |
| REQ-D20-008 | Auth/route contract | Guest/logout/session failure cannot access protected Pet/Home/Profile routes; valid restore keeps the intended route. | Testable now |
| REQ-D20-009 | Roadmap Day 20 | P0/P1 cases run at focused, module, API integration and Android journey layers with reproducible evidence. | Testable now subject to live emulator/API readiness |

## Risk model and techniques

- State transition: loading -> data/error/empty; draft -> save success/failure; selected pet -> update/delete normalization.
- Equivalence and boundary values: required text, 1/50 name, 1/80 breed/color, valid species enum, non-future date, 0.1/99.9 weight, 32-character microchip.
- Decision/permission: authenticated owner versus guest/non-owner; saved profile with photo success versus photo failure.
- End-to-end: List -> Form -> save -> Home -> Profile, then app background/resume where the Android harness permits it.
- Negative/error guessing: no token, stale session, backend timeout, offline, media bytes missing/storage failure, duplicate/non-owned operations, repeated tap.
- Regression selection: P1-IM-007/008/009/010 plus auth impacts P1-IM-002/005 and root Profile impact P1-IM-022.

## Test data

- `owner-a`: verified QA account, multiple pets, one pet with avatar and one without.
- `owner-b`: verified different account for owner-isolation checks.
- `empty-owner`: authenticated account with zero active pets where deterministic setup is available.
- Valid pet: unique name `Day20 Pet <run-id>`, species `dog`, breed `Corgi`, color `Vàng trắng`, weight `12.4`.
- Boundary/invalid variants: empty required fields, 51-character name, future date, weight `0`/`100`, invalid species, invalid microchip, invalid image bytes/storage failure.
- Network fixtures: loading, timeout/error, offline and retry-to-success.

## Execution order

1. Static inventory and test-quality audit against SRS/Impact/State.
2. Focused Flutter provider/widget/router/golden tests.
3. Focused backend service/route API tests.
4. Module/full mobile and backend regression, analyze, coverage, build/lint/audit.
5. Android readiness, seed, real backend integration journey, screenshot/logcat evidence and lifecycle/offline checks where safe.
6. Triage every failure into the Day 20 defect ledger; do not implement product fixes in Day 20.
7. Publish status report, QA manifest, evidence index and ledger verdict.

## Exit criteria

- Every P0/P1 row in the Day 20 matrix has `PASS`, `FAIL`, or explicit `BLOCKED` with evidence; no row remains unexecuted silently.
- Every product failure maps to SRS item, Impact ID and/or State ID, with severity, reproduction and Day 21 owner.
- No feature code is added or fixed during Day 20.
- Day 20 may be `PASS` only when required execution is complete and no untriaged P0/P1 remains. Day 21 still owns any fixes and G3A sign-off.

## Evidence root

`temp/proof/day20_20260716/`

## Execution result

- Focused Flutter Pet/Home/Profile/router: `58/58 PASS`.
- Golden regression: `7/7 PASS` at the locked 390x844 baseline.
- Full mobile regression: `226 PASS`, `1 intentional skip`, `0 fail`; Flutter analyze reports `0 issues`.
- Focused backend Pet route/service: `2 suites, 10/10 PASS`; full backend: `17 suites, 92/92 PASS`; build and lint PASS.
- Android emulator `emulator-5554` (Android 14/API 34, 1080x2400): Day20 integration `1/1 PASS`; APK build/install PASS; clean logcat filter for fatal/ANR/unhandled errors.
- Mobile coverage after full run: `5879/7697 = 76.38%`.
- `npm audit --omit=dev --audit-level=high`: `0 vulnerabilities`. The unfiltered development dependency audit remains a known non-product risk (5 vulnerabilities, including 1 high) and was not auto-fixed on a TEST day.
- No P0/P1 product defect was found. Two transient test-harness issues (missing Flutter stretch shader and an unoverridden authenticated Dio provider) were recorded as environment evidence and resolved in the Day20 integration harness without changing feature code.
