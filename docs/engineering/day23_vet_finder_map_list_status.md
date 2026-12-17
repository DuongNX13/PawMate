# Day 23 - P1-08 Vet Finder Map và P1-09 Vet List

## Verdict

**PASS.** Day 23 hoàn tất đúng scope `BUILD` của roadmap: Map và List dùng chung một phiên Vet Finder, giữ query/filter/dataset/selection/scroll khi chuyển màn, và vẫn có đường lui usable cho permission, API error, map tile unavailable và empty result. Day 24 (Vet Detail/Write Review) không được triển khai trong checkpoint này.

## Scope alignment

| Roadmap item | Day 23 result |
|---|---|
| P1-08 Vet Finder Map | Search/filter chips, current-location strip, map marker dataset, selected-clinic bottom sheet, retry khi map unavailable |
| P1-09 Vet List | Cùng query/filter/dataset với Map, cached list fallback, scroll preservation, empty/error/loading states, map switch |
| State continuity | `VetFinderSessionState` giữ query, city, filters, sort, radius, dataset, cursor, selected vet, map center và list offset |
| Permission/error fallback | Permission denied và API failure vẫn mở được List/cached result; map tile error chuyển sang surface “bản đồ tạm thời không khả dụng” với retry/list action |
| Visual boundary | Golden 390x844 và map bottom-sheet 360/412/430; không mở rộng sang Day 24 detail/review |

## Implementation

- Added shared session state in `mobile/lib/features/vets/application/vet_finder_session_provider.dart`; Map and List now read/write the same dataset and filter context.
- Extended `VetMapState`/notifier for cached dataset hydration, selected vet, map retry and unavailable-map state.
- Added map tile error detection and a recoverable fallback in `mobile/lib/features/vets/presentation/vet_map_canvas.dart` and `vet_map_screen.dart`.
- Updated `vet_list_screen.dart` with debounced search, stale-request serial guard, cached fallback, preserved scroll, and explicit filter refresh.
- Kept the existing router, app shell and bottom navigation unchanged.

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Focused Vet tests | `37/37 PASS` | `flutter test --no-pub test/features/vets` |
| Day 23 visual golden | `5/5 PASS` | `flutter test --no-pub test/visual/day23_vet_finder_golden_test.dart` |
| Focused + golden combined | `43/43 PASS` | `flutter test --no-pub test/features/vets test/visual/day23_vet_finder_golden_test.dart` |
| Full mobile regression | `238 PASS`, `1 intentional skip`, `0 fail` | `flutter test --no-pub` (skip requires local backend + seeded auth account) |
| Flutter analyze | `0 issues` | `flutter analyze --no-pub` and targeted Vet/integration analysis |
| Android integration | PASS | Map/List device tests pass on `sdk gphone64 x86 64` / Android 14 API 34 via `flutter test -d emulator-5554`; list-only `flutter drive` also passed |
| Android visual proof | PASS | [map screenshot](../../output-evidence/day23/device/day23-vet-map-android.png), [clean list screenshot](../../output-evidence/day23/device/day23-vet-list-android-clean.png) |
| APK packaging | PASS after rejecting mixed-root artifact | Fixed APK contains `AssetManifest.bin`, onboarding/pet image assets and `stretch_effect.frag`; temporary `P:` subst-drive build workaround was restored to the real `D:` Flutter path in ignored `android/local.properties` |

## Golden coverage

- `mobile/test/visual/goldens/day23/p1-08-vet-map-390x844.png`
- `mobile/test/visual/goldens/day23/p1-08-vet-map-bottom-sheet-360x844.png`
- `mobile/test/visual/goldens/day23/p1-08-vet-map-bottom-sheet-412x915.png`
- `mobile/test/visual/goldens/day23/p1-08-vet-map-bottom-sheet-430x932.png`
- `mobile/test/visual/goldens/day23/p1-09-vet-list-390x844.png`

## Evidence limits and risks

1. The spreadsheet skill was invoked, but this runtime exposed no workbook/artifact tool. Direct cell-level read of the SRS workbook was therefore not possible; scope was verified from the repository's extracted SRS JSON, annotated screen images, roadmap, master plan and Day 22 contract.
2. Map/API tests use deterministic fakes for repeatable golden/device proof. This checkpoint does not claim live tile-network or production API availability.
3. A combined two-test `flutter drive` attempt timed out while resetting the Android surface. The equivalent map/list integration tests pass independently under `flutter test -d emulator-5554`, and the list-only drive pass produced the clean list artifact above. This is recorded as harness behavior, not a product failure.
4. The Knowledge Vault checklist files referenced by the project rules were not present in this workspace, so that separate checklist gate could not be run.

## Day 23 DoD

- Map and List share one Vet Finder source of truth: **met**.
- Filter/query/selection/scroll survive Map/List navigation: **met by session-provider and screen tests**.
- Permission, API error, empty and map-unavailable states remain recoverable: **met by provider/screen/golden tests**.
- Existing shell/routes remain intact and Day 24 scope remains untouched: **met**.

## Post-check before opening Day 24

The residual Day 23 product gate was re-run from the path-safe `P:` workspace after the continuation request: focused Vet tests plus all Day 23 goldens completed **43/43 PASS**. No new product blocker was found. The remaining combined-`flutter drive` timeout is isolated to the multi-test Android harness reset and is covered by independent emulator test passes and the clean list-only drive artifact documented above.

Machine-readable implementation/test entry points: [session provider](../../mobile/lib/features/vets/application/vet_finder_session_provider.dart), [golden test](../../mobile/test/visual/day23_vet_finder_golden_test.dart), [map device test](../../mobile/integration_test/day23_vet_finder_device_test.dart), [list device test](../../mobile/integration_test/day23_vet_list_device_test.dart).
