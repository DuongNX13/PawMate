# Day 108 — Entry contract

Status: `IN PROGRESS`

## Dependency

- `D107-EXIT-20260917 = PASS` and `R0-RESCUE = SIGNED`.
- Adoption milestone `D58-EXIT-20260729 = PASS / G6 SIGNED`; Adoption routes are therefore production-approved. No new kill switch is introduced in this Day.

## Scope

- Complete DT-10 as a draft-only filter sheet for species, age and distance.
- Apply the filter only through `Áp dụng bộ lọc`; reset through `Xóa bộ lọc`.
- Extend the mobile/backend query contract with an age band that is cursor-bound.
- Add an optional normalized `ageMonths` persistence field while retaining `ageLabel` for display/backward compatibility.
- Ensure filtered no-results removes stale card actions and exposes only the recovery action.
- Add focused mobile/backend tests, golden coverage and migration contract checks.

## Allowed production paths

- `mobile/lib/features/adoption/**`
- `backend/src/services/adoption/**`
- `backend/src/features/adoption/**`
- `backend/prisma/schema.prisma`
- `backend/prisma/sql/day108_adoption_age_filter_*.sql`

Tests, Day108 harness/evidence, gate/report and append-only ledger/checkpoint files are also allowed.

## Protected paths

- Rescue production source and feature flags.
- Auth, Vet, Health, Profile and Preferences production modules.
- Historical gates/evidence and SRS workbooks.
- Dependency lockfiles unless a tool-generated schema client refresh requires no lock change.

## Exit criteria

1. Draft edits cause zero list request until Apply.
2. Species + age + distance are sent together in one applied query.
3. Clear resets all three filters in one refresh.
4. Age query validation, cursor fingerprint and repository filtering pass.
5. UX-28 shows no stale item CTA.
6. Adoption availability is reconciled against signed G6.
7. Focused mobile/backend/golden, analyze, lint, build and Prisma validation pass.
8. Open P0/P1 = 0 and no blocker remains before Day109.
