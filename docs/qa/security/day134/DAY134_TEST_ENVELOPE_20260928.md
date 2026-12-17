# Day 134 — Auth, abuse and private-media test envelope

**Status:** `LOCKED_BEFORE_EXECUTION`  
**Date:** 2026-09-28  
**Mission:** black-box acceptance of the frozen D131–D133 controls. This is a test lane, not authorization to repair production code without a separate Day134 deviation.

## Frozen basis

- D131 exit: production-mode config/JWT fail-closed behavior.
- D132 exit: authenticated private adoption-chat media and live synthetic Storage proof.
- D133 exit: distributed quota, refresh rotation/replay/logout, enumeration resistance, provider deadline and bounded Flutter recovery.
- Build under test: Day133 debug APK and the exact backend/mobile source hashes captured by the Day133 manifest. Any source, lockfile, schema or migration change invalidates the entry fingerprint.

## Targets

1. Local disposable PostgreSQL/PostGIS, Redis and two local API instances. All data and listeners are run-owned and removed after readback.
2. Supabase prelaunch project `qeoowayxfqyhfcgnrfnv`, using only run-owned synthetic Auth/Storage fixtures. Existing accounts, objects, buckets and policies are out of scope.
3. Flutter host integration test against the local API. No production backend deployment and no real device claim.

## Hard execution envelope

| Resource | Maximum |
|---|---:|
| HTTP requests in the complete Day134 live run | 300 |
| Concurrent requests | 10 |
| Duration per active test segment | 10 minutes |
| Aggregate uploaded bytes | 10 MiB |
| Local database rows created | 100 |
| Supabase Auth users created | 2 |
| Supabase Storage objects created | 10 |
| Paid-provider calls/spend | 0 |
| Bucket/policy/config mutation | 0 |

The ceilings are safety limits, not a target to consume. Provider email/OAuth is stubbed or disabled; no verification message is sent. Quota tests use local Redis and synthetic identities.

## Required oracle families

- `D134-V01`: auth success/failure/tamper/replay, production-mode startup and session-side-effect readback.
- `D134-V02`: logout through the real local HTTP backend and two clients; access/refresh denied after logout.
- `D134-V03`: distributed N+1 quota has no rejected side effect; participant/outsider/direct-object private-media boundaries hold on the frozen source.
- `D134-V04`: acceptance and cleanup/provenance validators reject missing cases, stale hashes, mock-only proof, required skips and residual fixtures.

## Data and cleanup

- IDs, emails and object keys carry the Day134 run ID. No existing user/object is selected, read for content or mutated.
- Denied operations require response denial plus database/session/object side-effect absence.
- Cleanup deletes only exact run-owned rows, Redis namespace keys, Supabase Auth users and object keys, then reads back absence. `FLUSHALL`, wildcard object deletion and blanket bucket changes are forbidden.
- Evidence stores hashes/counts/status only. JWTs, refresh tokens, provider keys, passwords, raw private media and service-role values must not be persisted.

## Stop conditions

- Any dependency gate/hash or source/build fingerprint drift.
- Target identity differs from the allowlist or data classification is uncertain.
- A required case is skipped, mock-only, inconclusive or lacks a side-effect oracle.
- Product behavior fails. Preserve first failure and stop; a separate approved deviation is required before code repair.
- Request/object/account budget is reached, cleanup cannot be proven, or the same harness/environment failure recurs after one bounded correction.

