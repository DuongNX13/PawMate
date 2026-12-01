# Day 105 — Rescue Functional, Privacy và Android TEST

Status: `IN PROGRESS`  
Entry date: 2026-09-17  
Dependency: `D104-EXIT-20260917 = PASS`

## Quality claim

The final Day104 Rescue build preserves functional transitions, privacy and
owner authorization across Home, Map, Detail, report review, location and flag
modes, and its critical read-only Android journey renders on API 35 without
fatal/ANR.

## Frozen SUT and boundaries

- APK under test:
  `01d7ee3c2ff12bfcd056bd60b4aa8933ef8509358271c7f23427cfe339c91616`.
- Production writes are forbidden. Device proof uses test-only deterministic
  sources and must not call a live write API.
- Production mobile/backend source, routes, schema, feature flags, dependencies
  and lockfiles are denylisted.
- One evidence-based harness correction is allowed. A product failure closes
  Day105 as FAIL and is handed to Day106; it is not fixed in this lane.

## Exact P0/P1 denominator

| ID | Pri | Behavior / oracle | Primary layer |
|---|---|---|---|
| D105-01 | P0 | Collapsed/expanded list stays in place and exposes at most five cases | Widget |
| D105-02 | P0 | Selected map marker opens the matching basic card | Widget |
| D105-03 | P0 | Marker-card detail CTA opens the exact case detail | Router/widget |
| D105-04 | P1 | Case detail renders authoritative data and recoverable loading/error states | Widget |
| D105-05 | P0 | Report review cannot publish before confirmation; back retains draft | Widget |
| D105-06 | P0 | Final confirm publishes once and syncs Home/Map/Detail | Provider/integration |
| D105-07 | P0 | Permission denied/service disabled retain clean manual fallback | Widget/service |
| D105-08 | P0 | Public location is approximate; precise coordinates remain owner-only | Backend contract |
| D105-09 | P0 | House number/contact/media privacy rules do not leak sensitive data | Mobile/backend |
| D105-10 | P0 | Owner status succeeds and propagates; viewer status returns 403 | Mobile/backend |
| D105-11 | P0 | Map unavailable/offline provides retry/manual path and recovers | Widget/device |
| D105-12 | P0 | Off mode covers eight surfaces with zero Rescue API/location calls | Router/widget |
| D105-13 | P1 | Browse-only and browse+create modes expose only allowed actions | Router/widget |
| D105-14 | P0 | Raw create-only flag fails closed; production defaults remain false/false | Compile/router |
| D105-15 | P1 | Rescue UI remains usable at narrow viewport and text scale 2.0 | Widget/device |
| D105-16 | P0 | API35 critical Rescue read-only journey completes on the frozen APK/source | Android emulator |
| D105-17 | P0 | Device log has zero fatal/ANR/platform-channel error in case window | Android logcat |
| D105-18 | P0 | Evidence/log/data scan finds no token, real contact or precise-user-location leak | Static scan |

## Exit criteria

- 18/18 rows executed; no NOT_RUN, INCONCLUSIVE or evidence-free PASS.
- P0/P1 product defects = 0; privacy leak = 0; owner bypass = 0;
  fatal/ANR = 0.
- Acceptance and cleanup/provenance validators PASS.
- Day105 production source delta is zero against entry baseline.

