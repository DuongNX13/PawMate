# Day 69 Phase 2 Android defect list

## D69-P1-001 — Prisma P2028 blocks Rescue reads and Adoption request creation

| Field | Value |
| --- | --- |
| Severity | P1 |
| Status | OPEN |
| Environment | `PawMate_API_35`, Android 15 / API 35 / x86_64 |
| Build | `output-evidence/day67/pawmate-day67-blocker-fixed-android-test-debug.apk` |
| APK SHA-256 | `522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e` |
| Runtime flags | staging `true/true`; production `false/false` |
| Backend | Local Node backend on `127.0.0.1:3000` |
| Database | PostgreSQL 17.10 + PostGIS 3.6.2 on `127.0.0.1:5432` |
| First observed | 2026-07-30 |
| Fix owner lane | Day 70 FIX |

### Expected

- Rescue Home loads the five most recent cases and keeps its list, nearby count, and map preview synchronized.
- Submitting an Adoption request creates the request, reaches success state ST-14, and opens P2-12 Shelter Chat.

### Actual

- `GET /rescue/cases?sort=recent&limit=5` returns HTTP 500. Tapping Retry reproduces the same failure fingerprint.
- `POST /adoption/listings/69000000-0000-4000-8000-000000000003/requests` returns HTTP 500.
- Prisma reports `P2028: Transaction API error: Unable to start a transaction in the given time`.
- The failure sites are:
  - `rescue-read-service.ts` while listing Rescue cases.
  - `prisma-adoption-repository.ts` while creating an Adoption request.
- The Adoption form remains populated after the failed submit. No data loss, unauthorized record, or permission leak was observed.

### Reproduction

1. Start the frozen Day 69 PostgreSQL, Redis, backend, and clean AVD lane.
2. Install the exact APK above and sign in with the synthetic test account.
3. Open Rescue. Observe the system-error state and tap Retry.
4. Seed the deterministic Adoption listing, open P2-09, continue through P2-10 and P2-11, fill the request, then tap `Gửi yêu cầu`.
5. Observe the system-error state and inspect the backend log.

### Evidence

- Rescue first failure: `output-evidence/day69/day69-rescue-home-exact.png`
- Rescue retry: `output-evidence/day69/day69-rescue-home-retry.png`
- Adoption request form: `output-evidence/day69/day69-adoption-request-exact.png`
- Adoption failed submit: `output-evidence/day69/day69-adoption-submit-result.png`
- Backend request/error stream: `output-evidence/day69/backend.stdout.raw.txt`
- Runtime health at the defect: `output-evidence/day69/day69-runtime-health-at-defect.raw.txt`
- Case-level results: `output-evidence/day69/day69-execution-results.json`

### Triage boundary

The fault site and stable runtime reproduction are confirmed. The underlying cause is not yet claimed. At the time of reproduction PostgreSQL had 100 maximum connections, one active and two idle connections, no ungranted locks, and no statement or idle-in-transaction timeout. Therefore connection exhaustion or a database lock is not supported by the captured evidence.

Day 70 must isolate Prisma client lifecycle, pool behavior, and interactive-transaction configuration; add a real PostgreSQL regression for both affected repositories; fix the product path; then rerun the five failed Day 69 cases plus full regression. Day 69 is a TEST lane and does not modify production source.

