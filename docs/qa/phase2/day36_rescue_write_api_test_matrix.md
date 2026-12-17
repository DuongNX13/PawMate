# Day 36 - Rescue write API test matrix

Verdict: `PASS` on 2026-07-21.

| Layer | Scenarios proven | Evidence |
|---|---|---|
| Contract | all eight Day 36 endpoint markers; idempotency; exact location privacy; 10/50 MiB cross-layer media policy | `backend/tests/phase2.contract.test.ts` |
| Write service | draft create/update/publish, owner/viewer, optimistic version, invalid payload, status transition, comments, discussion and outbox | `backend/tests/rescue.write.service.test.ts` |
| Route | authentication, idempotency header, owner denial, envelopes and exact error mapping for all eight endpoints | `backend/tests/rescue.write.routes.test.ts` |
| Location privacy | deterministic 0.003° uncertainty-cell projection, radius bound, address/coordinate redaction, coordinate validation and no exact-field serialization | `backend/tests/rescue.location-privacy.test.ts`, `backend/tests/day38.rescue.contract.test.ts` |
| Media service | request/replay/size/MIME/hash, sanitize/finalize/reject, public-object rollback and staging cleanup | `backend/tests/rescue.media.service.test.ts` |
| Media sanitizer | JPEG/PNG/WebP parsing; EXIF/location removal; MP4 metadata box removal; malformed input fails closed | `backend/tests/rescue-media-sanitizer.test.ts` |
| Storage adapter | bucket visibility/limits, signed upload, private download, public write/read URL and both delete paths | `backend/tests/rescue.media.storage.test.ts` |
| PostgreSQL repository | idempotency replay/conflict, advisory-lock concurrency, atomic media reorder, publish/outbox, comment/discussion/status and media terminal states | `backend/tests/rescue.day36.persistence.integration.test.ts` |
| Migration | additive/idempotent apply, RLS/no PostgREST grants, checks/FKs/indexes and 50 MiB schema ceiling | `backend/prisma/sql/day36_rescue_write_*.sql` |
| Supabase cloud | exact-project patch/postflight plus real staging -> sanitize -> public-read -> cleanup lifecycle | `output-evidence/day36/` |

## Permission and privacy assertions

- A viewer cannot update/publish another user's draft or change another user's case status.
- Public case data never receives exact coordinates, raw address, staging key, original hash or owner-only contact data.
- Comment payloads cannot carry location fields.
- Unverified, rejected, already attached or foreign-owned media cannot be attached.
- The original upload remains private; only the sanitized derivative receives a public URL.
- A failed database finalize removes the command-specific public derivative before returning an error.

## Duplicate, rollback and concurrency assertions

- Same idempotency key plus same payload replays the stored response without repeating side effects.
- Same key plus different payload returns `IDEMPOTENCY_001`.
- Concurrent same-key draft creation converges on one persisted response.
- Draft media reorder releases and reattaches the complete ordered set atomically.
- Publish creates the case/private location/media links/status event/outbox within one transaction.
- Failed mutations do not leave a partial case, attachment or outbox event.

## Gate totals

- Full backend: 28 runnable suites and 212 runnable tests PASS.
- Real local Rescue PostgreSQL: 3 suites and 8 tests PASS.
- Cloud schema: 18/18 proof rows match expected values.
- Cloud media: metadata removed, public hash matched, staging/public cleanup passed.
- Production dependency audit: 0 vulnerabilities.
- P0/P1 blocker at Day 36 sign-off: 0/0 known.

No Day 36 blocker remains.
