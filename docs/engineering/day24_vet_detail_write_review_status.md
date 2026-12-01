# Day 24 - P1-10 Vet Detail và P1-11 Write Review

## Verdict

**PASS.** Day 24 hoàn tất đúng scope `BUILD`: Vet Detail là source of truth cho clinic info, media placeholder, services, rating và reviews; Write Review có auth/validation/duplicate handling, photo upload contract và refresh ngược về detail/review state. CTA gọi điện/chỉ đường có candidate fallback an toàn. Day 25 feature-test scope là bước tiếp theo; Health chưa mở.

## Scope alignment

| Roadmap item | Day 24 result |
|---|---|
| P1-10 Vet Detail | Media/hero, clinic info, hours/status, services, rating distribution, review preview/list and recoverable detail/review error states |
| P1-11 Write Review | Auth token gate, rating/body validation, max 3 photos, review photo upload, submit, duplicate-review error and success invalidation |
| External CTAs | `tel:` rejects an empty/invalid number; directions tries native Maps/Waze candidates then Google web fallback |
| Navigation | Detail receives `returnTo`; Map and List route into Detail with their source path and back preserves that source |
| Boundary | 390x844 detail and review-sheet goldens; no Health implementation and no Day 25 defect-test work mixed into this day |

## Implementation

- Hardened `mobile/lib/features/vets/presentation/vet_detail_screen.dart` with source-aware back navigation and current review copy; successful review invalidates both review list and detail providers.
- Hardened `mobile/lib/features/vets/presentation/vet_actions.dart` with pure URI builders and invalid-phone guard.
- Wired `returnTo` through `mobile/lib/app/router/app_router.dart`, `vet_map_screen.dart` and `vet_list_screen.dart`.
- Added targeted CTA, source-back, and visual tests plus 390x844 goldens under `mobile/test/visual/goldens/day24/`.

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Focused Vet suite | `43/43 PASS` | `flutter test --no-pub test/features/vets` after CTA/navigation additions |
| Day 24 detail/review golden | `2/2 PASS` | `flutter test --no-pub test/visual/day24_vet_detail_review_golden_test.dart` |
| Day 24 + Vet combined | `45/45 PASS` | `flutter test --no-pub test/features/vets test/visual/day24_vet_detail_review_golden_test.dart` |
| Full mobile regression | `245 PASS`, `1 intentional skip`, `0 fail` | `flutter test --no-pub` |
| Flutter analyze | `0 issues` | Full `flutter analyze --no-pub` and targeted Vet analysis |
| Backend review/Vet routes | `2 suites, 11/11 PASS` | `npm test -- --runTestsByPath tests/review.routes.test.ts tests/vet.routes.test.ts` |
| Source-back navigation | `2/2 PASS` | `mobile/test/features/vets/vet_detail_navigation_test.dart` |
| Visual proof | PASS | [detail golden](../../mobile/test/visual/goldens/day24/p1-10-vet-detail-390x844.png), [write-review golden](../../mobile/test/visual/goldens/day24/p1-11-write-review-390x844.png) |

## Day 24 DoD

- Review submit persists through the API contract and invalidates Detail/List review state: **met by mobile widget tests and backend route tests**.
- Call/directions CTA is safe and has external-app fallback: **met by URI tests and action implementation**.
- Fixed CTA and review sheet remain usable at 390px and long text/keyboard states: **met by goldens and existing overflow/keyboard tests**.
- Detail back returns to the originating Map/List context: **met by source-back tests**.

## Evidence limits

- Photo picker and live external Maps/Phone applications are represented by deterministic URI/provider tests; no claim is made that a particular emulator has those external apps installed.
- Workbook direct-cell verification remains unavailable in this runtime; scope used the extracted SRS artifacts and roadmap anchors already recorded in the Day 23 checkpoint.
- The single intentional full-suite skip still requires the local backend and seeded auth account; it is unrelated to Vet Detail/Write Review.

Machine-readable implementation/test entry points: [detail screen](../../mobile/lib/features/vets/presentation/vet_detail_screen.dart), [CTA builders](../../mobile/lib/features/vets/presentation/vet_actions.dart), [golden test](../../mobile/test/visual/day24_vet_detail_review_golden_test.dart), [navigation test](../../mobile/test/features/vets/vet_detail_navigation_test.dart).
