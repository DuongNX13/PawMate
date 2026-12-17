# Day 132 — prelaunch-main live-test preflight

Status: **READ-ONLY PREFLIGHT COMPLETE; LIVE WRITE SCOPE BLOCKED BY MISSING PRIVATE BUCKET**. This is an addendum, not a replacement for `D132-ENTRY-20260922` or a Day 132 exit gate.

## Target and authorization observed

- Target: Supabase project `qeoowayxfqyhfcgnrfnv`, previously labelled production in `docs/qa/phase2/day34_rescue_migration_review.md`. User states the app is prelaunch and has no real-user data.
- User approved reading configuration/count metadata and creating/cleaning only run-owned synthetic accounts, chat and media; no policy change, whole-bucket visibility change, or mutation of pre-existing objects.
- A follow-up decision is pending because the read-only inventory revealed 16 existing Auth users and no `adoption-chat-media-private` bucket. Their identities were not read. The current permission does not authorize creating that missing bucket.

## Read-only browser inventory

On 24 September 2026, the dashboard showed project `Healthy`; Auth displayed `Total: 16 users`. Storage displayed six buckets: `rescue-media-staging` (private), `rescue-media-public` (public), `review-photos` (public), `posts` (private), `pet-photos` (private) and `avatars` (private). The first two have 50 MB limits, JPEG/PNG/WebP/MP4 allowed MIME types, and a displayed policy count of zero. The dashboard displayed no files in the staging and public Rescue buckets. `adoption-chat-media-private` was absent. These are UI observations, not an independently hashed Storage inventory; no object bytes, user identifiers or service keys were read.

The local backend `.env.local` Supabase URL host resolves to the same project ref; its database and Redis URLs point to localhost. No credential value was printed or copied. A dashboard banner said Supabase was investigating a technical issue; live test health must be checked at execution time.

## No-bucket-mutation safety work

`rescue-media-storage.ts` previously called `updateBucket` on all three existing buckets during every `ensureReady`, including reads. Added an explicit `verify_existing` mode that checks bucket name, public flag, file limit and MIME set, then fails closed on missing or mismatched buckets without calling `createBucket` or `updateBucket`. Default `bootstrap` behavior remains unchanged. The Day 132 live harness must construct storage in `verify_existing` mode and inject it into both media services; merely setting `.env.local` and launching the default app is unsafe under this scope.

Counterfactual: three new focused tests failed on the old implementation (3 failed/8 passed, exit 1) because it updated or created buckets. After the change, 11/11 focused tests passed. A further injection test confirms `buildApp` accepts the verified Storage dependency without constructing the default bootstrap adapter: 12/12 focused PASS; backend build and lint exited 0. The full coverage run immediately before the injection wiring had 409 PASS and 10 pre-existing conditional DB skips, exit 0; production-dependency audit reported zero vulnerabilities, exit 0. That earlier full run does not cover the later wiring change and must be rerun before exit. Skips are not Day 132 acceptance proof.

The post-injection regression was rerun on 24 September: 410 PASS, 10 pre-existing conditional skips, zero failures; build, lint and Prisma validation exited 0 and the production dependency audit found zero high-or-greater vulnerabilities. The Day 132 script set now has 40/40 PASS, including a separate prelaunch-main authorization validator. That validator does not weaken or edit the disposable-target denylist. It requires an exact project, explicit bucket-creation approval, untouched existing users/objects, no policy/existing-bucket mutation and exact private-bucket settings; its PASS is local authorization-shape proof only, not cloud proof.

`backend/scripts/day132-storage-preflight.ts` then performed a read-only service-role metadata check against the approved project ref. It confirmed both Rescue buckets match the expected public/private flag, 50 MiB limit and JPEG/PNG/WebP/MP4 MIME set, while `adoption-chat-media-private` is absent. No Storage object, Auth identity, policy or bucket was written. The secret-safe machine record is `output-evidence/security/day-132/prelaunch-main-readonly-20260924/storage-preflight.json`.

## Hard stops before any cloud write

1. The 16 existing Auth users remain out of scope regardless of classification. The live harness must create new run-owned synthetic Auth users, record their IDs, and delete only those IDs. Do not read or change pre-existing accounts.
2. The operator must explicitly approve creating the missing private bucket, or choose another target where it already exists. Do not infer that permission from fixture/object approval and do not repurpose another purpose's bucket.
3. A separate, strict prelaunch-main allowlist must record the approval and exact run-owned accounts, rows and keys; the current disposable-target validator intentionally rejects this production-labelled ref and must not be bypassed by changing its denylist.
4. The live harness must independently read back the effective Supabase ref, bucket settings, local database/Redis target, existing object counts and the exact create/delete receipts before mutations. Inject the `verify_existing` adapter through `buildApp(..., { rescueMediaStorage })`; no `bootstrap` mode, bucket update, policy edit, whole-bucket flip, overwrite or deletion of a pre-existing key.
5. Stop on a mismatched ref/config, unclear ownership, service instability, unexpected object/user data, failed positive control, residual public path, or cleanup readback failure. Preserve first-failure evidence; do not open Day 133 until V01–V04 and cleanup pass.

Rollback is limited to enumerated run-created accounts, local database rows and Storage keys. Database backup alone is not a rollback for Storage objects; do not represent it as such.
