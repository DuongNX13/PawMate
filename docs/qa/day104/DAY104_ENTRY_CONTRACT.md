# Day 104 — Rescue backend sync, owner enforcement and feature flags

Status: `IN PROGRESS`  
Entry date: 2026-09-17  
Dependency: `D103-ANDROID-REVALIDATION-20260917 = PASS`

## Objective

Close the Rescue integration contract across publish, Home, Map and Detail;
retain backend owner enforcement; and prove all production feature-flag modes
without changing the production defaults.

## Locked behavior

1. A successful publish returns the authoritative `RescueCaseDetail` produced
   by the backend and synchronizes Home, Map and Detail from that result.
2. A successful owner status update synchronizes Home, Map and Detail; a viewer
   cannot invoke the write source.
3. Effective flag modes are:
   - `false/false`: browse and create disabled.
   - `true/false`: browse enabled, create disabled.
   - `true/true`: browse and create enabled.
   - Raw `false/true` must fail closed to effective `false/false`.
4. The eight flag-off surfaces are Rescue Home, Create, Create Details, Case
   Detail, Map, Comment, Status and Discussion. Direct/deep links fall back to
   Rescue safely and must not call Rescue read/write/location APIs while off.
5. Production compile-time defaults remain `false/false` until a later release
   gate explicitly changes them.

## Test-first contract

- RED: the pre-Day104 mobile publish flow discards the published detail and
  invalidates Home only, so an integration assertion for Home + Map + Detail
  synchronization must fail.
- GREEN: the final flow retains the authoritative published detail and applies
  one shared synchronization operation to Home, Map and Detail.
- Mobile flag-mode tests cover all four raw combinations and all eight off
  surfaces, including zero API calls in the off mode.
- Backend focused tests prove owner success and viewer rejection at both
  service and route boundaries.
- Focused tests run first, followed by the Rescue suites, analyze/build, backend
  lint/build/tests and a production-default proof.

## Change allowlist

- Rescue mobile write source, create state/notifier, synchronization helper and
  publish/status presentation callers.
- Rescue router/availability only if a failing flag contract requires it.
- Focused Day104 mobile/backend tests and evidence scripts.
- Day104 evidence, report, gate and ledger entries.

All unrelated dirty worktree content is denylisted. Backend contracts, database
schema, navigation destinations and production feature-flag defaults may not be
changed unless a focused RED test proves the stated Day104 contract impossible
without that change.

## Stop conditions

- A new product defect outside the contract.
- A repeated failure after one evidence-based correction for the same class.
- A required backend/environment proof that cannot be made deterministic.

Day 105 remains `NOT_STARTED` until the Day104 exit gate is `PASS`.
