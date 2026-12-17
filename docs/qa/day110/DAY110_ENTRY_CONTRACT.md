# Day 110 — Entry contract

## Dependency

Day 109 is PASS with open P0/P1 = 0. Day 110 is the only active execution
day. Day 111 remains NOT_STARTED in this task.

## Scope

- Complete P2-12 Shelter Chat with exactly three SRS quick replies.
- Verify composer and media review, persisted draft and failed-send retry.
- Preserve server-authoritative message ordering, read state and unread count.
- Enforce adopter/shelter participant authorization and deny nonparticipants.
- Keep session/offline/error recovery explicit and draft-safe.
- Prove 360×800, text scale 2.0 and open keyboard do not hide the composer.

## Allowed production paths

- `mobile/lib/features/adoption/**`
- `backend/src/features/adoption-chat/**`
- `backend/src/services/adoption-chat/**`

No schema, backend contract, feature flag, production or cloud write is
authorized unless a verified Day 110 defect requires an explicit deviation.

## Exit criteria

- Nonparticipants cannot read/send/mark-read/upload chat content.
- Failed or interrupted sends preserve a retryable local draft.
- Three quick replies and media review use the canonical SRS wording.
- Ordering/unread and session/offline recovery tests pass.
- 360×800/text-scale-2/IME stress proof passes without composer obstruction.
- Focused and Adoption-wide tests, analyze/build/lint/Prisma and diff gates
  pass with open P0/P1 = 0.
