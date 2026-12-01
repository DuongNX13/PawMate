# Day 20 - Pet/Home/Profile Defect Ledger

Status: `CLOSED - NO PRODUCT DEFECT`

No P0/P1 product defect was found. The following test-environment findings were resolved before the final Android PASS and are retained for reproducibility:

## Defect template

| Defect ID | Severity | Test ID | SRS / Impact / State | Environment/build | Reproduction | Expected | Actual | Evidence | Owner/day | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| ENV-D20-001 | P2 / test environment | D20-PHP-008 | N/A (harness) | Flutter 3.41.6, Android emulator | First Android run with the module journey | App test launches without missing runtime assets | `Asset 'shaders/stretch_effect.frag' not found` before the flow | `codex-rtk-safe-20260716-151848-cc458f4b.raw.txt` | Day 20 | RESOLVED in test harness by disabling overscroll shader |
| ENV-D20-002 | P1 / test environment | D20-PHP-008 | N/A (harness wiring) | Android debug APK, workspace backend 3001 | Run the form save with only `dioProvider` overridden | Pet POST uses the workspace API and returns to the list | `PetApi` uses `authenticatedDioProvider`, so the request stayed on the form/default API | `codex-rtk-safe-20260716-153024-98e36257.raw.txt` | Day 20 | RESOLVED by overriding `authenticatedDioProvider` in the integration harness |

Rules:

- Product failures found on Day 20 are recorded here before any fix work.
- P0/P1 owner is Day 21 unless the result is proven to be a test/environment defect.
- Test-environment failures are still recorded with attempted command, error, evidence path and unblock action.
- No defect is marked closed without focused retest plus the required broader regression evidence.
