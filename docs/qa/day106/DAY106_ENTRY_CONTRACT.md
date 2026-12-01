# Day 106 — Rescue FIX/RETEST

Entry date: 2026-09-17. Dependency: `D105-EXIT-20260917 = PASS`.

## Scope and branch

The approved roadmap requires fixing Day105 product defects, focused retests of
owner/viewer, privacy, location and flags, and the Android critical journey.
Day105's closed defect ledger has **zero product defects**. Therefore this run
uses the roadmap's **no-product-change reconciliation** branch. Do not invent a
product fix or repeat the full Day103 TalkBack matrix. A new product defect must
retain its first-failure reproduction before any scoped repair.

## Boundaries

- Allowed writes: Day106 test runner/validator, documentation, gates, append-only
  execution ledger, continuity checkpoint and the new Day106 evidence directory.
- No production Flutter/backend/router/schema/flag/dependency/lockfile changes.
- Keep Day103/104/105 historical evidence and gates immutable.
- Android API35 uses an owned disposable clone; serial 5556 must be unoccupied.
  No shared ADB reset, no upgrade, no unrelated process shutdown.
- Reuse the frozen Day104 production APK for install/hash/cold-launch. The fresh
  deterministic Android journey is a separate test-only APK, not live API/DB proof.
- One evidence-based correction per harness/environment failure class. Preserve
  the first failure; recurring failure stops that branch. No model/API evaluations.
- Do not start Day107 in this task.

## Exact retest rows

| ID | Required oracle |
|---|---|
| D106-01 | Day105 gate/artifact integrity and zero product-defect reconciliation |
| D106-02 | Fresh backend owner/viewer route/service/repository tests |
| D106-03 | Fresh public/precise/contact/media privacy tests |
| D106-04 | Fresh location lifecycle/manual fallback/8-second deadline tests |
| D106-05 | Fresh collapse/marker/detail/review/publish synchronization widget tests |
| D106-06 | Fresh off, raw-create-only fail-closed, browse-only, full flag tests |
| D106-07 | API35 Home → marker → selected card → exact case detail |
| D106-08 | API35 narrow viewport/text scale 2.0 critical Home render |
| D106-09 | Fresh device fatal/ANR/platform-channel scan and evidence secret scan |
| D106-10 | Production source delta zero, installed production hash/smoke, owned-device cleanup |

## Definition of Done

10/10 rows with executable/artifact proof; P0/P1 product defects zero; zero new
location/contact leak; focused tests and analyze successful; original AVD and
protected source/gates unchanged; acceptance and cleanup validation PASS.
Full regression/R0 sign-offs remain Day107. Real-device GPS, iOS/VoiceOver and
live PostgreSQL persistence are not added to this retest lane. Existing dependency
audit findings are retained, not relabeled release-ready or silently repaired.
