# Day 109 — Adoption request lifecycle and DT-03 report

## Verdict

**PASS.** Day 109 closes with open P0/P1 = 0. Day 110 may start.

## Delivered behavior

- `GET /adoption/requests` now returns a server-authoritative
  `listingAvailability` for every request: `available`, `unavailable`,
  `expired` or `deleted`.
- The repository derives that value from the current listing status and soft
  deletion state. The mobile client parses it strictly and never invents
  availability from cached request data.
- DT-03 removes stale profile navigation for expired/deleted listings, keeps
  an existing private chat reachable and exposes `Khám phá bé khác` as the
  safe recovery action.
- Submit success exposes the two intended destinations: private chat and
  `Xem đơn của tôi` at `/adoption/requests`.
- Request status rendering covers submitted, reviewing, approved, rejected
  and cancelled. Status labels can wrap to two lines instead of truncating.
- Duplicate active requests remain blocked at database, repository/service,
  API and client error-handling layers (`ADOPTION_006`).

## Counterfactual and verification

| Gate | Result |
|---|---|
| Backend RED | PASS — repository omitted `listingAvailability` |
| Mobile RED | PASS — model/UI/submit CTA contract was absent |
| Backend focused GREEN | 33/33 PASS |
| Backend Adoption regression | 97/97 PASS |
| Backend harness final | 11/11 PASS |
| Mobile focused GREEN | 25/25 PASS |
| Mobile Adoption regression | 123/123 PASS |
| DT-03 and existing Adoption goldens | 6/6 PASS after generation and replay |
| Flutter analyze | PASS, zero findings |
| Android debug build | PASS |
| Backend build/lint | PASS |
| Prisma generate/validate | PASS |
| Scoped `git diff --check` | PASS |

The first lint/analyze run correctly rejected one nested ternary and one
unused test import. Both were fixed in the single bounded correction cycle and
the final gates are clean. Prisma's first validate command lacked
`DATABASE_URL`; the final parse-only validation used a non-routable local test
URL and did not connect to or write a database.

## Visual review

The DT-03 expired-listing golden was reviewed at original resolution. It uses
the PawMate warm ivory background, teal hierarchy, mint/cocoa status treatment,
48dp-class actions and natural Vietnamese wrapping without overflow.

- Golden: `mobile/test/visual/goldens/day109/dt-03-expired-adoption-request-390x844.png`
- Bytes: `170922`
- SHA-256: `a219ed9d58675c359763b0ff63c5627bc6c27edbc2bd86c362d80d824272cb6f`

## Build artifact and boundaries

- APK: `mobile/build/app/outputs/flutter-apk/app-debug.apk`
- Bytes: `172959521`
- SHA-256: `cb0349e09df7ce39e8b45f89dd9525388992ed692a2ccde8dc8d3a790c9294ad`

No schema migration, live database write, cloud write, feature-flag change or
production deployment was attempted. The existing chat test emits a non-fatal
off-screen tap warning; it is in Day 110 chat scope and is not used as proof
for the Day 109 request-lifecycle verdict.
