# Day 36 - Rescue write, media, comment and status API status

- Date: 2026-07-21
- Verdict: `PASS`
- Dependency: Day 35 `PASS`
- Scope: P2-02, P2-03, P2-06, P2-07 and P2-08 mutation contracts

## Delivered

- Draft create/update/publish with owner checks, optimistic versioning, idempotency and one transaction per mutation.
- Exact lost-location storage stays private; only the deterministic coarse public location is copied to the published case.
- Comment creation and authenticated discussion read; comment payloads reject location fields.
- Owner-only `missing -> found` status transition with expected-version protection.
- Transactional outbox events for publish, comment and status changes with deterministic dedupe keys.
- Presigned private media staging, content/hash verification, metadata stripping, sanitized public derivative and cleanup paths.
- JPEG/PNG/WebP validation plus a pure ISO-BMFF MP4 sanitizer that removes location-bearing metadata containers and fails closed on malformed boxes.
- Shared media policy: image 10 MiB, video/bucket 50 MiB. API, SQL, bucket configuration and contract test use the same values.

## Cloud alignment

The initial 100 MiB bucket policy was rejected by the live Supabase Free project. Supabase documents a 50 MB Free-plan ceiling, so the product contract was reduced to 50 MiB (`52428800` bytes) for video and bucket limits.

Verification on project `qeoowayxfqyhfcgnrfnv` (`DuongNX13's Project`) proves:

- private `rescue-media-staging` and public `rescue-media-public` buckets both use `52428800` bytes and the four approved MIME types;
- a JPEG carrying GPS-like EXIF content was uploaded privately, sanitized, read publicly with matching hash, then removed from both buckets;
- staging/public cleanup both returned `true`;
- cloud SQL postflight reports two 50 MiB constraints, zero legacy 100 MiB constraints, 14 critical checks, zero invalid constraints and 12/12 valid required indexes.

All Chrome/Supabase UI operations used `browser-use` through CDP. No Chrome Extension was used.

## Verification

| Gate | Result |
|---|---|
| Full backend ESLint | PASS |
| TypeScript build | PASS |
| Prisma schema validation | PASS |
| Prisma Client normal-engine generate | PASS, v6.19.3 |
| Full backend suite | 28 suites, 212 tests PASS; 3 suites/8 DB tests skipped by default |
| Real local Rescue PostgreSQL integration | 3 suites, 8 tests PASS |
| Day 36 media/storage/contract focused suite | 3 suites, 28 tests PASS |
| Coverage | PASS without configured numeric threshold; 80.78% statements / 80.75% lines |
| Production dependency audit | 0 vulnerabilities |
| Local migration/postflight | PASS: 14 critical checks, 2 current 50 MiB constraints, 0 legacy 100 MiB constraints |
| Supabase migration/postflight | PASS: 18 proof rows on the exact project |
| Supabase media lifecycle proof | PASS, sanitized hash matched and both objects deleted |

Primary machine-readable proof: `output-evidence/day36/day36-write-api-proof-20260721.json`.

## DoD assessment

- Draft/publish/media/location/comment/discussion/status contracts are wired route -> service -> repository/storage: PASS.
- Positive and negative owner/viewer paths are covered: PASS.
- Duplicate/idempotency, concurrent request, media failure and transaction rollback behavior are covered: PASS.
- Exact location and raw media metadata are not exposed publicly: PASS.
- Local and cloud schema/storage are aligned: PASS.
- P0/P1 blocker: none known.

Recommendation: close Day 36 and open the independent Day 37 Rescue backend feature test.

## Day 37 handoff

- Execute rollback and clean migration only on an isolated disposable local database.
- Independently retest CRUD/read/geo/media/comment/status, owner/viewer, idempotency and concurrency.
- Treat any P0/P1 finding as a stop condition before Day 38 sign-off.
