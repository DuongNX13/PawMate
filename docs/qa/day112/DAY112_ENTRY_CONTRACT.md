# Day 112 — Adoption, Chat and Preferences feature-test contract

## Dependency

Day 111 is verified `PASS` with open P0/P1 = `0/0`. Its signed report,
acceptance manifest and immutable APK match the byte counts and SHA-256 values
declared by `D111-EXIT-20260918`.

Day 112 is a `TEST` lane. Day 113 remains `NOT_STARTED` until this lane has a
complete execution report and defect list.

## Scope and denominator

The P0/P1 denominator is 16 test groups:

1. filter draft and atomic apply;
2. filter → profile navigation;
3. profile → request submission;
4. duplicate active request rejection;
5. My Adoption Requests status and chat hand-off;
6. expired/deleted listing recovery;
7. adopter chat journey;
8. shelter-participant chat journey;
9. nonparticipant read/send/mark-read denial;
10. chat ordering, unread and idempotent retry;
11. request-form IME resilience;
12. chat-composer IME resilience;
13. offline request draft preservation;
14. offline chat draft preservation;
15. privacy/default propagation to Chat and Rescue consumers;
16. Android multi-role journey and accessibility/parity proof.

## Write boundary

- Production Flutter/backend/router/schema/feature-flag writes are forbidden.
- Test, harness, report, gate, ledger and evidence artifacts are allowed.
- No cloud or production database writes are authorized.
- Android journeys use deterministic in-process QA sources and production
  screens; they do not seed or mutate a remote service.
- A product defect is recorded for Day 113 and is not fixed in this lane.

## Exit criteria

- 16/16 P0/P1 groups executed with retained fresh evidence.
- Authorization, privacy and data-loss defects = 0.
- Canonical Adoption/Chat/Preferences goldens pass and are reviewed.
- Android adopter, shelter-participant and outsider journeys pass on API 35.
- Focused and full mobile/backend suites, analyze, build, lint, Prisma,
  contract and dependency gates pass or an explicit non-PASS verdict is issued.
- Production source hashes remain unchanged from the Day 112 baseline.

