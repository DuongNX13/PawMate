# Day 64 — Phase 2 Full Regression / G7

**Date:** 2026-07-30  
**Branch:** `feature/day40-rescue-create-20260723`  
**Base:** `b882788d575afb46a021285b211d1cc4b7f2a3a8`

## Outcome

Day 64 is **PASS**. All 16 Phase 2 screens have code, test and canonical visual evidence; all 28 Phase 2 impacts are mapped in the Day 64 execution overlay and are PASS. No new P0/P1/P2 defect was found.

## Executed gates

| Gate | Result | Evidence |
|---|---:|---|
| Rescue focused P2-01..08 | 49/49 PASS | `output-evidence/day64/phase2-rescue-focused.raw.txt` |
| Adoption focused P2-09..12 | 109/109 PASS | `output-evidence/day64/phase2-adoption-focused.raw.txt` |
| Support/router P2-13..16 | 103/103 PASS | `output-evidence/day64/phase2-support-focused.raw.txt` |
| Representative viewport/permission/offline/persistence matrix | 87/87 PASS | `output-evidence/day64/phase2-representative-matrix.raw.txt` |
| Canonical Phase 2 visual tests | 22/22 PASS | `output-evidence/day64/phase2-canonical-visual.raw.txt` |
| Full mobile regression | 651 PASS, 1 intentional baseline skip, 0 fail | `output-evidence/day64/mobile-full-coverage.raw.txt` |
| Full backend regression | 343 PASS, 8 configured PostgreSQL skips, 0 fail | `output-evidence/day64/backend-full.raw.txt` |
| Mobile analyze | PASS, 0 issues | `output-evidence/day64/flutter-analyze.raw.txt` |
| Backend lint | PASS | `output-evidence/day64/backend-lint.raw.txt` |
| Screen code-test-evidence verifier | 16/16 complete | `output-evidence/day64/day64-screen-code-test-evidence-audit.json` |
| Android production build | PASS, fail-closed flags | `output-evidence/day64/pawmate-day64-production-fail-closed.apk` |
| Android staging build | PASS, explicit `true/true` flags | `output-evidence/day64/pawmate-day64-staging-opt-in.apk` |

## Coverage and artifacts

- Global mobile coverage: `12905/15286 = 84.42%`.
- Production APK SHA-256: `AF8C52DD412D860F8D2426104C7A9FC2C454BA0D641D2E87423697BFA7E28241`.
- Staging opt-in APK SHA-256: `5AD69D502538A935B325F6330B142CBD85F69D8D9FAB62C755A5745A5A125C82`.
- Production Rescue flags remain `false/false`; staging verification uses `PAWMATE_RESCUE_BROWSE_ENABLED=true` and `PAWMATE_RESCUE_CREATE_ENABLED=true`.

## Non-blocking exceptions

- One intentional mobile baseline skip remains unchanged.
- Eight backend PostgreSQL tests remain configured opt-in skips in this Windows run; the authoritative Supabase cloud proof remains the Day 50/51 chain.
- Hosted iOS compile/render and VoiceOver remain in G4C; this Windows lane makes no iOS claim.
- The OSM tile policy message in map tests is an informational warning, not a test failure.
- Historical files under `mobile/test/visual/failures/` are stale diagnostic images and are excluded from current evidence.

## Exit decision

G7 may be signed. Day 65 can open for testcase design and test-data freeze.
