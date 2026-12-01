# Day 108 — Adoption contract and DT-10 filter report

## Verdict

**PASS.** Day 108 closes with no open P0/P1 defect. Day 109 may start.

## Delivered behavior

- The filter sheet keeps species, age and distance as a local draft. No list
  request is issued until `Áp dụng bộ lọc` is activated.
- `Xóa bộ lọc` resets all three dimensions with one refresh.
- Age is sent as the normalized `ageGroup` contract
  (`under_1`, `one_to_three`, `over_three`) and is included in the cursor
  fingerprint.
- Distance opt-in resolves location once and applies the complete draft
  atomically. Location is not requested for species/age-only filtering.
- UX-28 renders a dedicated no-results state. Card actions are absent; the only
  recovery is `Xóa bộ lọc`.
- The backend repository uses a nullable normalized `age_months` field. The
  additive migration has preflight, patch, postflight and fail-closed rollback.
  Unknown legacy labels stay null instead of being guessed.
- Adoption availability remains production-approved by the signed G6 gate;
  no new feature flag was introduced.

## Verification

| Gate | Result |
|---|---|
| Mobile RED counterfactual | PASS — pre-fix compile failed on missing `AdoptionAgeGroup`, `ageGroup` and `applyFilterDraft` |
| Backend RED counterfactual | PASS — pre-fix compile failed on missing `ageGroup` query contract |
| Mobile focused provider/widget | 52/52 PASS |
| Mobile Adoption suite | 122/122 PASS |
| DT-10 golden generation + replay | 4/4 PASS |
| Flutter analyze | PASS, zero findings |
| Android debug build | PASS; 172,959,521 bytes; SHA-256 `505c47a124a3199d48383fc41592f76641616232efd49d39fccc24d4a9a223f2` |
| Backend Day108 focused | 4/4 PASS |
| Backend Adoption suite | 92/92 PASS |
| Backend build | PASS |
| Backend lint | PASS |
| Prisma generate/validate | PASS |
| Scoped `git diff --check` | PASS |

The Android build emitted Kotlin incremental-cache warnings because the
workspace alias and Pub cache are on different drive roots. Gradle fell back
and the authoritative build exit was 0 with the APK present; this is not a
product defect.

## Visual review

The new DT-10 golden was inspected at original resolution. The sheet keeps the
anchor palette, readable hierarchy, 48dp-class controls, natural Vietnamese
wrapping and explicit Apply/Clear actions. It has no overflow at 390×844 and
the existing 320×568/text-scale-2 filter stress test also passes.

Golden: `mobile/test/visual/goldens/day108/dt-10-adoption-filter-390x844.png`
(116,360 bytes; SHA-256
`8bb0e42b668be149e8eb63de6345bc4bc1311050439f7396bc22c414bb340ceb`).

## Migration boundary and residual risk

No cloud or production database write was attempted. SQL readiness is proven
by deterministic contract tests and Prisma validation, not by a fresh live
PostgreSQL transaction. Deployment must execute preflight → backup → patch →
postflight under the normal database change lane. This is a deployment step,
not an open Day 108 implementation defect.
