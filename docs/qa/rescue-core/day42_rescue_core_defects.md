# Day 42 — Rescue core defect ledger

## RC-D42-001 — Published draft is reused by a new create flow

- Severity: **P1**
- Status at Day 43 exit: **CLOSED**
- Trace: SRS P2-02; roadmap Day 43 `draft/process restart proof`
- Reproduction:
  1. Create and publish a valid Rescue draft.
  2. Return to Rescue Home.
  3. Open `Tạo tin báo mất` again in the same app process.
- Expected: a new clean client draft with no `draftId`, no previous content,
  and `published == false`.
- Actual: `rescueCreateProvider` still owns the published server `draftId` and
  `published == true`; the new flow can continue from stale published state.
- Impact: a second alert can target an already-published draft or carry stale
  data across flows.
- First-failure evidence:
  `output-evidence/day42/first-failure-RC-D42-001.json`.
- Required Day 43 fix: reset only after successful publish when a new create
  flow begins. Never reset after network/error failure because the contract
  requires preserving the retryable draft.
- Resolution: `completePublishedFlow()` is called only after a successful
  publish; the Home provider is invalidated before navigation. Day 43
  list/create/map and fresh-provider tests PASS.

## Triage summary

- P0 open: 0
- P1 open: 0
- P2/P3 open: 0
- False positives: 0
- Deferred-by-roadmap: comment/status/discussion routes remain fail-closed
  until Day 45/46 and are not classified as defects.
