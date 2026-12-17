# Day 69 — Phase 2 Android execution report

## Outcome

Day 69 test execution is complete, but the release gate is **FAIL** because one reproducible P1 product defect remains open.

- Selected/executed: **63/63**
- Mandatory P0/P1 executed: **62/62**
- Passed: **58**
- Failed: **5** (four P0-priority cases and one P1-priority case)
- Representative P2 case: **1/1 PASS**
- Product defects: **1 P1**, no new P0
- Data loss observed: **none**
- Permission or ownership leak observed: **none**
- Production mobile-source drift during TEST lane: **none**

## Frozen inputs

| Input | Value |
| --- | --- |
| Workbook | `docs/qa/pawmate_android_test_cases_v1.xlsx` |
| Workbook SHA-256 | `dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86` |
| Dataset SHA-256 | `a40f2d3b5a08f6f229e1a71e02932ba7675e25ea911a5a177d966577af68dcc1` |
| Android APK | `output-evidence/day67/pawmate-day67-blocker-fixed-android-test-debug.apk` |
| APK SHA-256 | `522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e` |
| Device | `PawMate_API_35`, Android 15 / API 35 / x86_64, 1080×2400, 420 dpi |

The selector covers all 16 canonical Phase 2 screens, all 28 impacts, and 15 referenced states. P1-08/P1-10 are referenced only by the cross-phase Health-to-Vet journey.

## Results by layer

| Layer | Result |
| --- | --- |
| Focused mobile suites | PASS — 260 tests, zero retry |
| Full mobile regression | PASS — 652 tests and one intentional skip |
| Mobile line coverage | 84.46% — 12,910 / 15,286 lines |
| Focused backend Phase 2 | PASS — 23 suites / 246 tests; 3 suites / 8 tests are configured PostgreSQL opt-in skips |
| Full backend | PASS — 41 suites / 343 tests; 3 suites / 8 tests are configured skips |
| Flutter analyze | PASS — no issues |
| Backend lint | PASS |
| Backend build | PASS |
| Production dependency audit | PASS — zero vulnerabilities |
| Exact-APK Android black-box | FAIL — `D69-P1-001` |
| TEST-lane source verification | PASS — 186/186 production mobile files unchanged |

The green automated suites use mocked or non-opt-in persistence paths in several places. The exact APK against the real local PostgreSQL runtime caught Prisma P2028 in Rescue and Adoption. The runtime result therefore takes precedence over the green unit/widget result.

## Failed test cases

| Test case | Priority | Result |
| --- | --- | --- |
| `TC-IMP-023-P` | P0 | Rescue Home opened but mandatory list/map synchronization failed |
| `TC-IMP-025-P` | P0 | Production-data Rescue case card could not be presented |
| `TC-IMP-026-P` | P0 | Rescue Home/map synchronization could not be proven |
| `TC-IMP-042-P` | P0 | Adoption request submit returned HTTP 500 / P2028 |
| `TC-IMP-043-P` | P1 | P2-12 chat journey was blocked by the failed request creation |

All five failures trace to `D69-P1-001`. Negative-state checks passed: the app displayed a bounded system-error state, retained the Adoption draft, exposed Retry, and did not create an unauthorized or partial record.

## Known baseline exceptions

- `D67-P2-002`: Vet result-count/fallback presentation; unchanged and unrelated.
- `D67-HARNESS-001`: 320×568 hit-test warning inside a passing test; unchanged and unrelated.
- G4C hosted iOS/VoiceOver proof remains outside this Windows Android lane.

## Gate decision

Day 69 satisfies execution completeness and evidence requirements, but fails the product-quality exit condition because `D69-P1-001` remains open. The next eligible lane is **Day 70 FIX**, limited to the transaction failure and its required regression coverage. Day 69 must not be relabeled PASS until the five failed cases and full regression pass on a newly identified exact build.

Primary machine-readable evidence:

- `output-evidence/day69/day69-execution-results.json`
- `output-evidence/day69/day69-evidence-manifest.json`
- `docs/management/gates/D69-EXIT-20260731.json`

