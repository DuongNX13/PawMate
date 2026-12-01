# Day 35 - Rescue read API status

- Date: 2026-07-21
- Verdict: `PASS`
- Dependency: Day 34 `PASS` on local PostgreSQL and Supabase project `qeoowayxfqyhfcgnrfnv`
- Scope: public list/detail data for P2-01 Rescue Home, P2-04 detail and P2-05 map

## Delivered

- `GET /rescue/cases` with status/species/date filters, geo radius, recent/distance sorting, opaque cursor and canonical `pageInfo`.
- `GET /rescue/cases/:caseId` with public detail and `RESCUE_003` not-found behavior.
- Anonymous access plus optional bearer overlay; an invalid optional token stays anonymous.
- Public DTO allowlist. Exact/private location, owner identifiers, private contact, storage key, hash and relation internals are never serialized.
- Public species projection maps `bird`, `rabbit` and persistence `other` to API `other`.
- Cursor is bound to the exact filter/sort/geo fingerprint.
- Prisma public list runs both ordered-ID and hydrated-record reads inside one `REPEATABLE READ` snapshot.
- Typed enum predicates and tuple keyset seek preserve PostgreSQL index eligibility.

## Persistence and cloud alignment

Four partial public-feed indexes were added for the stable `(lost_at DESC, id DESC)` cursor:

- `rescue_cases_public_recent_idx`
- `rescue_cases_public_status_recent_idx`
- `rescue_cases_public_species_recent_idx`
- `rescue_cases_public_species_status_recent_idx`

Local and Supabase postflight both report `4/4` indexes valid/ready and `4/4` partial. `ST_DWithin` remains eligible for `rescue_cases_public_location_gist_idx`.

The cloud patch was applied through `browser-use` against `DuongNX13's Project`; no Chrome Extension was used.

## Verification

| Gate | Result |
|---|---|
| Full backend ESLint | PASS |
| TypeScript build | PASS |
| Prisma schema validation | PASS |
| Prisma Client generate, normal engine | PASS |
| Full non-DB backend suite | 22 suites, 131 tests PASS; 2 integration suites skipped by default |
| Rescue local PostgreSQL regression | 4 suites, 14 tests PASS |
| Day 35 route/service/repository/contract focused review | 42 tests PASS |
| Coverage | PASS, no repository numeric threshold; all files 82.78% statements / 82.77% lines |
| Production dependency audit | 0 vulnerabilities |
| Local query-plan structural re-audit | PASS |
| Supabase index preflight/apply/postflight | PASS: preflight 0, postflight count/valid/partial = 4/4/4 |
| Independent P0/P1 review | 0/0; `SHIP WITH NOTES` |

Primary machine-readable proof: `output-evidence/day35/day35-read-api-proof-20260721.json`.

## DoD assessment

- List/detail/map data is wired through route -> service/mapper -> Prisma repository: PASS.
- Geo/filter/cursor/not-found/error paths are tested: PASS.
- Real PostgreSQL persistence and PostGIS are proven: PASS.
- Privacy and permission boundaries have no P0/P1 finding: PASS.
- Local/cloud index state is aligned: PASS.
- Open blocker: none.

Recommendation: close Day 35 and open Day 36.

## Residual notes for Day 36/37

- Owner private contact remains intentionally unavailable on the public read endpoints. Day 36 must not weaken this boundary implicitly.
- Synthetic-volume `EXPLAIN ANALYZE/BUFFERS` remains a capacity benchmark follow-up; index correctness and eligibility are already proven.
- The inherited `buildApp` dependency-injection gate can disable Prisma in partial-injection tests. Default production composition is unaffected; treat this as P2 test-composition cleanup.
