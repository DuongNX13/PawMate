# Day 112 — Adoption, Chat and Preferences feature-test report

## Verdict

**PASS.** All 16/16 P0/P1 test groups passed. Open product P0/P1 = `0/0`;
authorization, privacy and data-loss defects = `0`. Day113 remains
`NOT_STARTED`.

## What was tested

- The complete adopter path: filter → pet profile → adoption request → My
  Requests → Chat.
- Duplicate request, expired/deleted listing recovery, message ordering,
  unread state and idempotent retry.
- Adopter and shelter chat participation plus outsider denial before composer
  or message disclosure.
- Request/chat IME behavior, offline draft preservation and recovery.
- Notification/privacy propagation into Chat and Rescue presentation.
- Android API 35 multi-role journeys and text-scale 2.0 accessibility/parity.

The Android journeys reuse production screens with deterministic in-process QA
sources. They do not seed, call or mutate a remote API/database.

## Results

| Gate | Result |
|---|---|
| P0/P1 matrix | 16/16 PASS |
| Mobile focused Adoption/Chat/Preferences + canonical visuals | 180/180 PASS |
| Backend focused routes/services/repositories | 115/115 PASS |
| Android multi-role journeys | 4/4 PASS on API 35 |
| Android large-text/accessibility | 3/3 PASS on API 35 |
| Mobile full suite | 890 PASS + 1 declared live-backend skip |
| Mobile line coverage | 86.41% (15,373/17,791) |
| Backend full suite | 365 PASS + 10 declared test-database skips |
| Backend line coverage | 82.49% from the authoritative full-suite log |
| Flutter analyze | PASS, zero findings |
| Backend build and lint | PASS |
| Prisma generate and validate | PASS |
| Preference API compatibility | PASS, four endpoints |
| Dependency audit | PASS at high threshold; 0 high/critical, 1 low dev-tool advisory |
| Production source integrity | PASS, 213/213 protected files unchanged |
| Android runtime diagnostics | PASS, zero fatal/ANR/platform-channel errors |
| Cleanup | PASS; owned emulator stopped and shared D110 APK hash restored |

## Visual and accessibility review

The P2-09 through P2-16 canonical golden set passed in both the focused and
full runs. Original-resolution review covered the adoption deck, pet profile,
request form, shelter chat at 360/390/412/430 widths, notification settings and
privacy defaults. The narrow chat layout intentionally keeps quick replies in
a horizontal scrolling row; it does not truncate an enabled primary CTA.

On Android API 35, Adoption Request, Shelter Chat and My Adoption Requests kept
their headings readable at text scale 2.0. The role matrix verified adopter,
shelter and outsider behavior without exposing the composer to a denied user.

## Declared exclusions and residual risk

The single mobile skip requires a running local backend and seeded E2E account.
The ten backend skips require an explicitly configured disposable test
database. Day112 forbids production/cloud database writes, so these tests were
not silently pointed at an external environment and are not counted as PASS.
Repository, route and service contracts for the Day112 denominator passed.

The remaining low `esbuild` advisory affects a development server dependency;
there are no high or critical audit findings. A dedicated golden replay after
the accepted suites hit a known Flutter native-assets path-with-spaces harness
failure; the branch was stopped after one correction because the identical
goldens already had two fresh passing executions.

## Integrity

No production Flutter/backend source, schema, route, API contract, navigation,
feature flag, cloud resource or production data was changed. The five-item
bottom navigation stayed at SHA-256
`9ad8ad6fc1a188b0e761daad476c29b8c6941e1cfabf2611be4e8dde2a403fe7`.
The shared APK path was restored to signed D110 SHA-256
`cb0349e09df7ce39e8b45f89dd9525388992ed692a2ccde8dc8d3a790c9294ad`.

Evidence root:
`output-evidence/ui-v033-v034-runtime/day-112/run-20260918-121737/`.

