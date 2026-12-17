# Day 42 — Rescue core traceability matrix

## Test claim

Day 42 evaluates whether P2-01 through P2-04 can support the list → create →
detail journey for owner and viewer without leaking private location/contact
data. Test time, network responses, identities, media and coordinates are
deterministic test data.

| ID | SRS / risk | Layer and oracle | Main state | Evidence | Result |
|---|---|---|---|---|---|
| D42-LIST-01 | P2-01 functional | Widget + fake API | populated list | `rescue_home_live_screen_test.dart` | PASS |
| D42-LIST-02 | P2-01 negative/state | Provider | empty, error, retry, stale | `rescue_home_provider_test.dart` | PASS |
| D42-LIST-03 | P2-01 concurrency | Provider | late response ignored | `rescue_home_provider_test.dart` | PASS |
| D42-LIST-04 | P2-01 filtering | Provider/API query | status/species/query/cursor reset | `rescue_home_provider_test.dart` | PASS |
| D42-NAV-01 | P2-01 → P2-04 navigation | Integrated widget/router | list item opens real detail | `day42_rescue_core_feature_test.dart` | PASS |
| D42-CREATE-01 | P2-02 functional | Provider + fake write API | create, patch, publish | `rescue_create_provider_test.dart` | PASS |
| D42-CREATE-02 | P2-02 media | Model/provider + backend | MIME, size, item count, sanitizer | mobile provider + backend media suites | PASS |
| D42-CREATE-03 | P2-02 location/privacy | Model + backend | exact private, approximate public | mobile provider + backend privacy suites | PASS |
| D42-CREATE-04 | P2-02 responsive | Widget | 360/390/412/430, text scale 1.3 | `rescue_create_screen_test.dart` | PASS |
| D42-DRAFT-01 | P2-02 process restart | Integrated provider/widget | reopen create after publish | `day42_rescue_core_feature_test.dart` | **FAIL — RC-D42-001** |
| D42-DRAFT-02 | P2-02 offline | Provider | failed request retains draft | `rescue_create_provider_test.dart` | PASS |
| D42-DETAIL-01 | P2-04 owner | Widget/API | owner actions visible | `rescue_case_detail_screen_test.dart` | PASS |
| D42-DETAIL-02 | P2-04 viewer/permission | Widget/model | owner action hidden, missing permission false | detail + API tests | PASS |
| D42-DETAIL-03 | P2-04 deleted | API/widget | typed 404, recoverable UI | detail + API tests | PASS |
| D42-DETAIL-04 | P2-04 privacy | Widget/model | no phone, address, exact coordinates | detail tests | PASS |
| D42-ROUTE-01 | P2-01..04 flags | Router | production false/false, staged true/true | router/availability tests | PASS |
| D42-ROUTE-02 | P2-01..04 auth/deep link | Router | protected routes fail closed | auth/route tests | PASS |
| D42-VISUAL-01 | P2-01 visual | Golden | staged/live 360/390/430 | Rescue live/staged goldens | PASS |
| D42-VISUAL-02 | P2-02/03 visual | Golden | create/info 360/390 | Rescue create goldens | PASS |
| D42-VISUAL-03 | P2-04 visual | Golden | detail 390 | Rescue detail golden | PASS |
| D42-API-01 | P2-01..04 API | Jest route/service/contract | envelopes, errors, privacy, idempotency | 12 focused suites | PASS, 153 tests |
| D42-DB-01 | P2-01..04 persistence | Opt-in PostgreSQL | read/write atomicity and pagination | 3 integration suites | NOT EXECUTED locally: 8 tests |

## Execution layers

| Layer | Observed result |
|---|---|
| Day 42 focused mobile file | 1 PASS, 1 FAIL |
| Rescue + router + Rescue golden focus | 112 PASS, 1 FAIL |
| Full mobile module/regression | 448 PASS, 1 intentional skip, 1 FAIL |
| Focused Rescue backend/API | 153 PASS, 8 configured skips |
| Full backend | 239 PASS, 8 configured skips |
| Day 38 unchanged persistence/cloud chain | `PASS_BY_UNCHANGED_ARTIFACT_CHAIN`; no new cloud write |

The configured-but-unexecuted database cases are not represented as observed
Day 42 passes. They remain an explicit environment exception; the unchanged
Day 38 chain is supporting evidence, not a substitute test result.

## Day 42 decision

Test execution is `PASS_WITH_DEFECT_FOUND`: all planned P0/P1 risk groups were
exercised and one P1 defect was isolated. Day 43 may open only to fix and
retest `RC-D42-001`; G5B remains closed.
