# Day 65 — Detailed Android Testcase Design and Test-data Freeze

**Date:** 2026-07-30  
**Branch:** `feature/day40-rescue-create-20260723`  
**Base:** `b882788d575afb46a021285b211d1cc4b7f2a3a8`

## Outcome

Day 65 is **PASS**. The Android execution pack is frozen at
`docs/qa/pawmate_android_test_cases_v1.xlsx` with 130 uniquely identified
testcases. It maps all 50 impact requirements, all 24 shared states and all 32
Phase 1/Phase 2 screens. No P0/P1 requirement is `UNMAPPED`.

This gate approves testcase design and test-data readiness. It does **not**
claim that the 130 cases have already been executed; their initial status is
`NOT_EXECUTED`, and the workbook requires the exact build SHA and device
profile before execution.

## Coverage contract

| Dimension | Result |
|---|---:|
| Testcases | 130/130 structurally valid |
| Impact requirements | 50/50 mapped |
| Shared states | 24/24 mapped |
| Total requirements | 74/74 mapped |
| P0/P1 unmapped | 0 |
| Screens | 32/32 mapped |
| Frozen synthetic data profiles | 25/25 |
| Phase 1 cases | 49 |
| Phase 2 cases | 63 |
| Cross-phase cases | 18 |
| P0 / P1 / P2 cases | 76 / 52 / 2 |

Every testcase contains `TC_ID`, linked requirement/screen/state IDs,
preconditions, frozen data IDs, numbered steps, numbered expected results,
cleanup, build SHA placeholder, device profile placeholder, evidence path,
defect field, owner and execution order.

## Workbook structure

1. `Dashboard` — live coverage formulas and gate status.
2. `Test_Cases` — 130 executable cases and evidence fields.
3. `Req_Inventory` — 74 normalized impact/state requirements.
4. `Traceability` — requirement-to-test mapping and negative coverage.
5. `Screen_Coverage` — 32-screen mapping without generic-state inflation.
6. `Test_Data` — 25 frozen synthetic profiles and reset rules.
7. `Execution_Order` — Day 66, 67, 69, 71 and 73 run order/owners.
8. `Sources_Assumptions` — SRS/source hashes and locked assumptions.

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Excel COM independent verifier | PASS, 23/23 checks | `output-evidence/day65/day65-workbook-verification.json` |
| Office package validation | PASS | `output-evidence/day65/officecli-validate.raw.txt` |
| Office structural/content issues | 0 | `output-evidence/day65/officecli-issues.raw.txt` |
| Used ranges and formula inventory | PASS | `output-evidence/day65/officecli-outline.raw.txt` |
| Dashboard live contract | PASS | `output-evidence/day65/officecli-dashboard.raw.txt` |
| HTML bad-token scan | PASS, 0 bad tokens | `output-evidence/day65/officecli-visual-audit.json` |
| Native visual review | 8/8 sheets reviewed | `output-evidence/day65/visual-native/` |
| Denylist mtime audit since D65 entry | PASS, 0 changed files | `output-evidence/day65/day65-denylist-mtime-audit.json` |
| Quiescent evidence manifest | 48 inputs, mismatch 0 | `output-evidence/day65/day65-evidence-manifest-revalidation.json` |

Workbook SHA-256:
`dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86`.

Test-data manifest SHA-256:
`37e6b867a002d8f2273c5ad2b3783d9e5ddee915bdfbb32f82921d1120d4526c`.

## Review fixes applied

- Fixed the Dashboard COM assignment so labels/contracts are present and the
  live gate formula returns `PASS`.
- Removed generic shared-state expansion from `Screen_Coverage`; screens now
  link only through exact screen IDs or their impact IDs. Shared states remain
  fully traceable in the requirement matrix.
- Restricted fonts/styles to actual used ranges, eliminating phantom columns
  and oversized HTML render ranges.
- Auto-fitted wrapped rows for long preconditions, steps, expected results and
  requirement statements; OfficeCLI reports zero overflow/content issues.

## Tooling note

The preferred spreadsheet authoring dependency was unavailable, and OfficeCLI
authoring was blocked by missing local .NET assemblies. The previously
authorized Excel/Office fallback was therefore used through a dedicated,
invisible Excel COM 16.0 instance. OfficeCLI remained the independent
read/validate/render layer.

## Locked exceptions

- Hosted iOS compile/render and VoiceOver remain in G4C and are outside this
  Android testcase pack.
- Production Rescue feature flags remain fail-closed `false/false`; staging
  activation evidence remains separate.
- Only synthetic `@pawmate.test` identities and approximate/non-sensitive
  location fixtures are allowed.

## Exit decision

Day 65 is complete. Day 66 may start only after the exact Android build SHA,
device/runtime profile and installation/smoke evidence are entered against the
frozen pack.
