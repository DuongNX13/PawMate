# Day 111 — Health Hub, preferences, privacy and profile completion report

## Verdict

**PASS.** P2-13 through P2-16 close with open P0/P1 = `0/0`. Day 112 is
still `NOT_STARTED`; this report does not open it.

## Delivered behavior

- **P2-13 Health Hub:** the emergency Vet CTA deterministically enables the
  24-hour and open-now filters before routing to
  `/vets/map?source=health-emergency`. The handoff is recoverable and does not
  create a second filter owner.
- **P2-14 Notification Preferences:** server values survive save/reopen,
  optimistic drafts survive a recoverable save error and account-scoped cache
  is cleared when the session disappears. A request that completes after
  logout can no longer restore the previous owner's cached preferences.
  Because PawMate v1 has no OS notification-permission integration, the UI
  gives manual system-settings guidance and does not claim that permission was
  granted or expose a non-functional settings CTA.
- **P2-15 Privacy Defaults:** all eight policy combinations map consistently
  into Rescue and Chat presentation. Unavailable preferences fail closed.
  Copy now matches the backend boundary: public Rescue locations use a 500m
  privacy radius and never expose exact coordinates. Phone and media copy now
  reflects the actual conditional review behavior.
- **P2-16 Profile Controls:** logout has an explicit adaptive confirmation on
  Android and iOS, cancel is side-effect free, and reentrant/repeated activation
  cannot duplicate the request. A failed logout keeps the session and exposes
  retryable feedback. Account deletion remains intentionally unavailable in
  PawMate v1: its separate acknowledgement explains that no deletion request
  was sent instead of fabricating an API success.

The shared five-item bottom navigation and repository navigation icons were not
changed.

## Defects corrected and counterfactual proof

| Defect | RED | GREEN |
|---|---|---|
| A single logout tap called the API without confirmation | `logout-red`, exit 1, expected 0 / actual 1 | `mobile-focused-post-format`, 54/54 PASS |
| Owner preference cache survived sign-out | `owner-cache-red-r2`, exit 1, expected null / actual cached model | `owner-cache-green`, 5/5 PASS |
| A late save could repopulate the old owner's cache | `owner-late-save-red`, exit 1, expected false / actual true | `owner-cache-green`, 5/5 PASS |
| Privacy UI promised 200m while backend enforces 500m | `privacy-copy-red`, exit 1 | P2-15 focused test and final golden PASS |
| Quiet-hours UI promised an unsupported emergency exception | `quiet-hours-copy-red`, exit 1 | P2-16 focused test and final golden PASS |
| Production dependency audit contained seven high findings | `backend-audit`, exit 1 | `backend-audit-final`, exit 0, no high/critical |

The first post-install backend build/test/lint commands were mistakenly run at
the same time as Prisma client generation and observed the client mid-swap.
Those failed artifacts are retained and classified as a harness concurrency
defect. The same commands passed sequentially after generation completed; no
product source was changed to hide that failure.

## Verification

| Gate | Result |
|---|---|
| Mobile focused preferences/profile/integration | 54/54 PASS |
| P2-13…P2-16 goldens | 4/4 PASS; inspected at original resolution |
| Mobile full suite with coverage | 890 PASS, 1 pre-existing live-backend skip; 86.39% line coverage |
| Backend full suite with coverage | 365 PASS, 10 database-integration skips; 82.49% line coverage |
| Flutter analyze | PASS, zero findings |
| Android debug APK build | PASS |
| Backend build and lint | PASS after sequential replay |
| Preference API compatibility | PASS, four endpoints |
| Prisma generate and validate | PASS |
| npm audit at high threshold | PASS; zero high/critical, one low dev-tool advisory |

The mobile skip is
`production logout revokes refresh and access tokens across sessions`; it
requires a running local backend and seeded E2E account. Backend skips are the
four guarded database suites (`day70.prisma-transaction`,
`rescue.day36.persistence`, `rescue.persistence` and
`rescue.read.persistence`), totaling ten tests. They require an explicitly
configured test database. Day 111 forbids live database writes, so neither skip
is counted as a PASS or silently exercised against an external database.

The remaining low advisory is limited to the development-server dependency
`esbuild`; production dependencies audit clean. No schema, production data,
cloud resource, router, API contract or feature flag was changed.

## Visual and build artifacts

- P2-13 golden:
  `mobile/test/visual/goldens/day60/p2-13-health-hub-390x844.png`
- P2-14 golden:
  `mobile/test/visual/goldens/day60/p2-14-notification-preferences-390x844.png`
- P2-15 golden:
  `mobile/test/visual/goldens/day61/p2-15-privacy-defaults-390x844.png`
- P2-16 golden:
  `mobile/test/visual/goldens/day61/p2-16-profile-controls-390x844.png`
- Immutable Day 111 APK:
  `output-evidence/ui-v033-v034-runtime/day-111/run-20260918-0943/d111-app-debug.apk`
- Evidence root:
  `output-evidence/ui-v033-v034-runtime/day-111/run-20260918-0943/`

The shared `mobile/build/.../app-debug.apk` path was restored to the signed Day
110 hash after copying the Day 111 APK to its immutable evidence path. This
keeps the historical D110 gate verifiable instead of silently mutating its
referenced artifact.
