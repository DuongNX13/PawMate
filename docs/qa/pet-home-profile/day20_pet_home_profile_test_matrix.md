# Day 20 - Pet/Home/Profile Traceable Test Matrix

Status values: `NOT RUN`, `PASS`, `FAIL`, `BLOCKED`, `SKIPPED-APPROVED`.

| Test ID | Priority | Type/layer | SRS item(s) | Impact ID(s) | State ID(s) | Test objective and deterministic proof | Status | Evidence | Defect |
|---|---|---|---|---|---|---|---|---|---|
| D20-PHP-001 | P0 | API integration | P1-06 2-9; P1-05 list | P1-IM-010 | ST-11/ST-12 | Create, list, update and soft-delete an owner pet; assert status, response contract, backend-owned ID and post-delete list. | PASS | `backend/tests/pet.routes.test.ts` focused, 10/10 | |
| D20-PHP-002 | P0 | API negative/security | P1-06 2-9 | P1-IM-010 | ST-12 | Reject unauthenticated/non-owner update/delete and invalid species/date/field values with canonical error/status. | PASS | `backend/tests/pet.routes.test.ts` focused, 10/10 | |
| D20-PHP-003 | P1 | API/provider resilience | P1-06 1/9/10 | P1-IM-010 | ST-12/ST-16 | Photo bytes/storage failure publishes no avatar, keeps the saved pet and retains the user draft for retry. | PASS | route + service contract focused, 10/10 | |
| D20-PHP-004 | P0 | Flutter provider | P1-05/P1-06 | P1-IM-009/010 | ST-11/ST-12 | Backend list replaces cache; create/update/delete preserves backend IDs and normalizes `selected_pet`; session revision resets list/selection/draft. | PASS | `pet_list_provider_test.dart`, focused mobile 58/58 | |
| D20-PHP-005 | P0 | Flutter widget | P1-05 1-8 | P1-IM-007/009/010 | ST-01/ST-02/ST-03/ST-04 | Pet List proves loading, network error/retry, empty CTA, populated thumbnail/card, detail/add routes and owner-scoped data. | PASS | Day18 pet screens + navigation, focused mobile 58/58 | |
| D20-PHP-006 | P0 | Flutter widget/BVA | P1-06 1-10 | P1-IM-008/009/010 | ST-04/ST-11/ST-12/ST-16 | Pet Form blocks invalid required/boundary values, preserves unfinished draft, edits existing pet and handles photo failure without losing saved profile. | PASS | Day18 pet screens/navigation, focused mobile 58/58 | |
| D20-PHP-007 | P0 | Flutter cross-screen | P1-07 3; P1-16 4 | P1-IM-007/010 | ST-03/ST-04 | Home and Profile show the same pet list; tapping a pet updates shared selection before opening detail. | PASS | pet navigation + profile focused, 58/58 | |
| D20-PHP-008 | P0 | Android/backend E2E | P1-05/P1-06/P1-07/P1-16 | P1-IM-008/009/010 | ST-11/ST-12 | On a real emulator target: Pet List -> Pet Form -> save -> Home -> Profile; assert the new backend pet appears across all consumers. | PASS | Android integration 1/1, APK build/install PASS | |
| D20-PHP-009 | P1 | Flutter navigation | P1-07 4-9 | P1-IM-008/011/017 | ST-02/ST-15 | Home add, Vet, Health, Reminder, Rescue and Adoption entries use canonical routes; back/root and shared bottom-nav state remain correct. | PASS | pet navigation focused, 58/58 | |
| D20-PHP-010 | P1 | Flutter widget/navigation | P1-16 1-9 | P1-IM-022/007 | ST-11/ST-12/ST-24 | Profile renders real account/pets, contracted Settings/Privacy/notification routes, logout and compact large-text layout; no duplicate add-pet affordance is claimed. | PASS | profile focused + golden, 58/58 and 7/7 golden | |
| D20-PHP-011 | P0 | Flutter router/security | P1-05/P1-06/P1-07/P1-16 route access | P1-IM-002/005/022 | ST-02/ST-03 | Guest, expired session and logout fail closed on all protected routes; valid secure-session restore returns to the intended route. | PASS | auth route guard/router focused within 58/58 | |
| D20-PHP-012 | P1 | Visual/responsive/a11y | P1-05/P1-06/P1-07/P1-16 visual items | P1-IM-007/008/009/010/022 | ST-03/ST-04/ST-12/ST-16 | Golden 390 plus representative 360/412/430 or compact large-text checks show no overflow, CTA/nav overlap, clipped content or unstable loading layout. | PASS | golden 7/7; full mobile 226 PASS + 1 intentional skip; analyze 0 | |
| D20-PHP-013 | P1 | Android lifecycle/resilience | P1-05/P1-06/P1-07/P1-16 | P1-IM-007/010/022 | ST-01/ST-02/ST-03/ST-12 | Check cold install/E2E launch and no fatal/ANR/unhandled logcat; cover offline/retry at widget/provider layer for this module day. | PASS | emulator API34 integration clean; final logcat fatal/ANR/unhandled filter empty; widget/provider error-retry coverage | |
| D20-PHP-014 | P1 | Contract/regression | P1-05/P1-06/P1-07/P1-16 | All linked Day 20 impacts | All linked Day 20 states | Full mobile and backend suites, Flutter analyze/coverage, backend build/lint/audit run with exact exit evidence. | PASS | mobile 226/1 skip; backend 17 suites/92; build/lint PASS; prod audit 0 | |

## Coverage gate

- Requirement mapping target: every `REQ-D20-001..009` maps to at least one row above.
- Critical impacts: P1-IM-007/008/009/010 each have positive, negative/state and cross-screen coverage.
- Residual platform scope: iOS/real-device parity remains a later release stage and is not claimed by Day 20 Android evidence.
