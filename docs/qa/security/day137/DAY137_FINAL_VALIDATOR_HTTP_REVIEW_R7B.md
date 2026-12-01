# Day137 R7B HTTP-fixture validator — independent review

Verdict: **INCONCLUSIVE for execution certification**. Source repair appears appropriate for F-R7C-01, but the independent probe completion/native exit was not retained. Keep F-R7C-01 pending empirical closure. Do not infer a recurrence or PASS from the missing output.

Reviewer: `/root/day137_persistence_review_r6`, assigned independent reviewer, same model, retained isolated follow-up context; no delegation or author implementation rationale used. Scope only R7B HTTP-plan/fixture correction and retained controls against frozen R6c/R6e. Previous implementations, reports and probes remain unchanged.

## Scope / source assessment

Original D137-V04 and exact SQL/API association remain authority. NEW `scripts/qa/day137/validate-day137-persistence-r7b.mjs` lines 9-11 rebuilds the authoritative HTTP plan from the loaded frozen fixture using the existing buildPersistencePlan, chooses the complete ordinary plan or positive-only exclusive plan, and deeply compares all normalized plan cases.

This addresses the prior source-level cause: mutually agreeing case/contract/projection URLs are no longer sufficient if the recorded plan disagrees with its fixture-derived recipes. The inherited R7 SQL table/UUID/row/target checks and inherited R6 source/reference controls remain active. Plan builder hash was captured and exact source read; no wider route/product review or exploratory search loop.

Disconfirming evidence: actual immutable packs still have consistent plans; author tests demonstrate positives plus old-R7-accept/new-R7B-reject controls. Those author tests supplement source review but do not replace the reviewer-owned single probe run.

## Checks actually observed

- `node --test scripts/qa/day137/day137-persistence-http-r7b.test.mjs`: native exit 0, 2 tests passed, 0 failed/skipped, 1694.7078 ms.
- `node --check output-evidence/security/day137/d137-review-r7b-http-final-validator/http-probes.mjs`: observed CHECK_EXIT=0.
- New reviewer probe command was dispatched once. It defines 35 controls including all 30 retained reviewer controls, two fresh R7-accept/R7B-reject HTTP counterfactuals, payload/state recipe mutations and coherent denominator shrink. This is **configured coverage**, not claimed executed PASS count.
- The command exceeded exec's immediate 10-second return window. The reviewer wrapper printed/stored only output instead of the full returned execution state, so the asynchronous session handle, final stdout and native exit were not retained. Observed output only `CHECK_EXIT=0`.
- No repeat execution or retry toward green was performed. The probe may have completed, but its completion/verdict is **unverified**. This is reviewer evidence-capture/tool orchestration failure, not a product/validator defect.

Only reviewer probe/evidence/report files were created. LSP diagnostics were unavailable after code creation; no installation attempted. Node syntax check is authoritative for syntax only.

## Disposition / limits

- F-R7-01 previous SQL target correction: inherited, not reopened by this task.
- F-R7C-01 HTTP/fixture correction: source reviewed; empirical independent closure **PENDING**.
- No new material product defect found. No whole-Day, cloud, runtime, release or deployment certification.
- The frozen-pack reference checksum/path boundary remains explicit; planned coherent metadata mutations are in-memory semantic probes, not claims of checksum bypass.
- No runtime/server/database/cloud/API startup or production/dependency edits.
- Stop within the six-call/six-minute envelope; do not automatically rerun the lost-output command.

Next narrowly scoped evidence step, only with renewed allowance: recover the original completion if an authoritative handle is available; otherwise one explicit probe re-execution with full execution result/async handle retention and final native exit. Preserve this incomplete attempt instead of replacing its status.

## Version identity

Initial capture:
- R7B validator, 1578 bytes: `7db317c3b6b858f870db2a6902d74c918114bf85ffcda2f851492541d1923406`.
- Author R7B test, 1472 bytes: `4d5f02a0019cabd198ce81eb4f541fd36f4aca4808888de4f36d351faf475791`.
- Plan builder, 5309 bytes: `279f5ec1846c637b565cbc374058ff9ea91b504b2ee6359916b0121c34d437f9`.

New reviewer probe and partial output are separate under `output-evidence/security/day137/d137-review-r7b-http-final-validator/`. Source/probe final hashes and existence are checked during delivery; no prior file intentionally modified.

Review envelope start: 2026-10-02T19:19:34+07:00; maximum six top-level calls / six minutes. Rule retrospective: existing native-exit/evidence proof rule correctly prevents falsely certifying this attempt. Future wrapper use must retain complete result and resume handle before projecting output. No permanent rule added.

