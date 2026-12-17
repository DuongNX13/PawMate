# Day 112 — Adoption, Chat and Preferences test matrix

All rows use fresh Day112 evidence. `PASS` means the required behavior was
observed; declared environment-dependent skips are not counted as passes.

| ID | P0/P1 test group | Primary proof | Result |
|---|---|---|---|
| D112-01 | Filter draft and atomic apply | Mobile focused tests; Android adopter journey | PASS |
| D112-02 | Filter to profile navigation | Android adopter journey | PASS |
| D112-03 | Profile to request submission | Android adopter journey | PASS |
| D112-04 | Duplicate active request rejection | Mobile and backend focused suites | PASS |
| D112-05 | My Requests status and chat hand-off | Mobile focused tests; Android adopter journey | PASS |
| D112-06 | Expired/deleted listing recovery | Mobile/backend focused suites; Android recovery journey | PASS |
| D112-07 | Adopter chat journey | Android adopter journey | PASS |
| D112-08 | Shelter-participant chat journey | Android shelter journey | PASS |
| D112-09 | Nonparticipant read/send/mark-read denial | Android outsider journey; backend route/service tests | PASS |
| D112-10 | Ordering, unread and idempotent retry | Mobile/backend focused suites | PASS |
| D112-11 | Request-form IME resilience | Mobile widget tests; Android text-scale proof | PASS |
| D112-12 | Chat-composer IME resilience | Mobile widget tests; Android text-scale proof | PASS |
| D112-13 | Offline request draft preservation | Mobile provider/widget tests | PASS |
| D112-14 | Offline chat draft preservation | Mobile provider/widget tests | PASS |
| D112-15 | Preferences/privacy propagation | Fresh Day61–63 mobile/backend focused tests | PASS |
| D112-16 | Android roles, accessibility and parity | API 35 multi-role 4/4 and accessibility 3/3 | PASS |

## State and evidence boundaries

- Build state: the Day112 QA APK is immutable in the evidence root. The shared
  APK path was restored to the signed D110 hash after device testing.
- API state: route/service/repository contracts were exercised using
  deterministic sources; no production API was mutated.
- Database state: no external or production database was started or written.
  Ten guarded database-integration tests remain declared skips and are outside
  the 16-group denominator; repository and persistence contracts passed.
- Android state: owned read-only API 35 emulator, serial `emulator-5556`, was
  stopped after capture. Logcat scan found zero fatal/ANR/platform errors.

