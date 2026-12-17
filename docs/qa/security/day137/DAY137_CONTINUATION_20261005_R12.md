# Day 137 — R12: Nearby Decimal fixed; Review Decimal and dependency audit still OPEN

## Decision

**BLOCKED / IN PROGRESS. No Day exit or next-Day entry.** Accepted baseline remains **150/325**, with **175 remaining**; full applicable state/field/effect coverage and early security signoff remain incomplete. The incomplete Vet matrix adds **zero canonical bindings**.

Roadmap remains D137 → D113–126 → D138–147. D138 also requires D126. No D113/D138/D139 was started.

## Approved narrow fix and provenance

User continuation after the specific proposal was interpreted, and announced before implementation, as approval for `D137-vet-decimal-deviation`: ONLY `backend/src/repositories/prisma-vet-nearby-store.ts` plus new `backend/tests/prisma-vet-nearby-store.decimal.test.ts`. Schema, SQL, API contract, mobile, router, flags, lockfile and cloud were not changed.

Installed actual `Prisma.Decimal` values 5.00/4.75/0 failed against pre-fix code (**RED native exit 1: 3 failed, 9 passed**). Adapter now recognizes Decimal and rejects non-finite Decimal conversion; existing number/string/null behavior is retained. Focused regression **GREEN native exit 0: 31 passed, 5 suites, zero skips**. Scoped adapter coverage: lines 95.83%, statements 92.59%, branches 76.47%, functions 87.5%; not full backend coverage and not a claim that all dimensions meet 80%.

Exact dirty pre-fix bytes were retained, not replaced from HEAD. Original source fingerprint `4736b5b96ea42d81a1962fa3f63080b061298e223f3e6280bdbac48f1809089e` → approved one-file delta plus one new test → new fingerprint `3e2b6254b9efe31418facffb642d0409713dee270b4b4fd125698b83e0d3526d`, 1106 protected source files. Earlier accepted evidence retains its original source identity. All other original 1104 paths and 3306 historical frozen evidence references match; old gates were not overwritten.

## Fresh real SQL/Redis matrix

R12 runner native exit **1**: **46/125 executed, 45 PASS, 1 FAIL, 79 NOT_RUN**, **50/220 requests**, cloud/model calls 0. The 10 Nearby recipes passed on the fixed source. This verifies the narrow Nearby correction, not the complete Vet slice. All 46 executed cases were replayed against unchanged independent SQL/field/effect oracles.

First failure `D137-R12-list-baseline-anonymous`: two visible reviews have ratings **5 and 3**, one hidden review has rating 1. Expected average of visible reviews **4**, API actual **null**; review count 2 and distribution are correct. SQL table content/rows are unchanged before/after. Oracle `REVIEW_SUMMARY` was preserved, not relaxed.

New defect **D137-REVIEW-DECIMAL-02** is in `backend/src/repositories/prisma-review-store.ts`: PostgreSQL numeric AVG becomes a Prisma Decimal object, but the adapter's readNumber does not accept it. Controlled production-adapter boundary diagnostic with actual installed Decimal reproduces Decimal4.00→null, while number4/string4.00→4. Diagnostic/typecheck native exits 0 mean **reproduced defect**, not product PASS. The review adapter remains unchanged from the frozen dirty baseline; no second production file was silently added to the allowlist.

## Quality gates

- Fresh closure build (`tsc -p tsconfig.json --outDir <owned evidence>/closure-build`) and full source/test lint: native **0**. Dedicated outDir avoids the package prebuild clean step touching existing dist.
- Full backend Jest: native **0**, **455 passed, 10 conditional skipped, 0 failed**, 54 passed suites. These exact 10 skipped test names were matched to the separate real DB4 run: **10 passed, 4 suites, zero skips**. Skips are not counted as PASS in the full run.
- `npm audit --json --audit-level=high --ignore-scripts`: native **1**, **10 High package findings, 1 Low, 0 Critical**. Ten High packages propagate the braces stack-exhaustion advisory through the development lint dependency tree; they are not ten independent root advisories. The Low is esbuild's Windows development-server advisory. Raw audit retained. No runtime exploitability or risk dismissal is claimed, and no dependency/lockfile upgrade was attempted.
- Full backend coverage was not run; adapter-scoped coverage is separate. Configured TypeScript LSP is unavailable and was not installed; executable compiler/lint/test checks ran.

## Cleanup and immutable closure

Disposable SQL rows 0, owned Redis keys 0, owned photo fixture removed, six ownership/cleanup booleans true. Fresh readback confirms ports55447/56387 free, owned PIDs3724/26148 absent, disposable postgres data removed. R12 envelope is CLOSED_FROZEN, original deadline retained, no reset/extension/runtime retry. **343 files** are frozen and immediately hash-verified a second time. Raw first failure remains intact. Secret scan covers JWT/Supabase-secret patterns in retained local synthetic evidence; it is not comprehensive PII certification.

Raw evidence roots: `output-evidence/security/day137/d137-vet-decimal-20261005-r12/` and `d137-local-vetlocal-20261005-r12/`. Separate artifacts: source-manifest, red-green-validation, product-defect, acceptance-validation, quality-validation, cleanup-provenance-validation, envelope-closure, evidence-manifest and freeze-validation.

## Next exact scope / approval required

Proposed extension: allow ONLY `prisma-review-store.ts` plus a new actual-Decimal regression test; keep SQL/schema/API/flags/lockfile/cloud unchanged. Capture its exact dirty rollback, red/green, then create a distinct new source/envelope for Vet revalidation. Do not restart R12 or reuse its partial records as a full PASS. Approval request was sent; no reply existed at this report's publication.

Dependency audit remediation is a separate deviation, not implicitly included in the review-adapter request; version/peer compatibility and rollback must be checked before any install. Remaining 175 canonical bindings and full state/signoff still require independent work, even after both rating defects are fixed.

This is implementation self-check/handoff integrity, **not a new independent agent review**. No release/merge/full-Day completion claim.
