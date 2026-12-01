# Day 22 - Vet Contract, Location và Map Foundation

## Verdict

**PASS.** Day 22 hoàn tất đúng loại ngày `BUILD`: khóa contract Vet trước Day 23 UI feature work, đồng bộ backend/mobile/OpenAPI và bảo vệ location/map fallback. Không triển khai thêm P1-08/P1-09 visual feature ngoài foundation contract.

## Scope alignment

| Roadmap item | Day 22 result |
|---|---|
| Search/filter/sort | Canonical query contract và backend validation được đồng bộ; existing route behavior được regression-protected |
| Geo/location fallback | Bounds `lat 8..24`, `lng 102..110`, radius mét `1000..10000`; permission denied/disabled không gọi API và không crash; timeout/unknown dùng center hiện tại hoặc Hanoi fallback |
| Clinic detail/review | Detail/review DTO, auth/status/error và pagination contract được khóa |
| Map/list state | `VetMapState` owns center/items/radius/filters/status; map markers chỉ dùng record map-ready có tọa độ |
| Call/directions side effects | Client-only `tel:` và directions fallback; không có server mutation |
| Day 23 boundary | Chưa làm marker/list visual feature mới, chưa mượn scope Day 23 |

## Implementation

- Backend Vet summary dual-emits canonical `vetId` and legacy `id` with equal values.
- Backend search/nearby/review-list responses dual-emit canonical `pageInfo` and legacy `pagination`.
- Flutter parsers prefer `vetId`/`pageInfo` and fall back to `id`/`pagination`; existing `.id` navigation remains source-compatible through the `vetId` getter.
- OpenAPI `1.1.0-day22` now describes the live Vietnamese geo bounds, meter radius, public read auth, canonical response schemas and compatibility aliases.
- Added machine-readable [Vet foundation contract](../architecture/pawmate_vet_contract_foundation_v1.json), human-readable contract and backend/mobile contract tests.

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Focused backend contract/routes/reviews/Phase 2 | `4 suites, 23/23 PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-162858-5997fa0c.raw.txt` |
| Focused mobile Vet contract/location/map/review | `33/33 PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-162812-259aeabb.raw.txt` |
| Full backend regression | `18 suites, 95/95 PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-163021-cb15a271.raw.txt` |
| Full mobile regression | `228 PASS`, `1 intentional skip`, `0 fail` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-163021-638ac190.raw.txt` |
| Flutter analyze | `0 issues` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-162952-6fb0d721.raw.txt` |
| Backend build/lint | `PASS/PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-162952-7154acf7.raw.txt`, `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-162952-2d9f6071.raw.txt` |
| Production dependency audit | `0 vulnerabilities` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-163108-fe51f94d.raw.txt` |
| OpenAPI and machine contract validation | YAML parses as OpenAPI 3.0.3; 123 refs resolve; JSON manifests parse | [validation record](../../temp/proof/day22_20260716/day22_contract_validation.md) |

## API contract check

The `api-contract-checker` review found two known migration surfaces and implemented the smallest safe rollout:

1. `id -> vetId`: compatible dual emission; Flutter prefers `vetId` while `.id` remains an alias.
2. `pagination -> pageInfo`: compatible dual envelope; Flutter prefers `pageInfo` while legacy `pagination.total` remains available.

No endpoint, method, auth boundary, error code, status code or destructive field removal was introduced. Public Vet reads stay public; review creation remains bearer-authenticated with `201`.

## Environment finding

The first mobile command from the workspace path with a space failed before tests because the `objective_c` native-assets hook invoked `D:\My Playground\tools\flutter` without quoting (`ExitCode 1`, raw `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-162722-9a9e2972.raw.txt`). The same command passed from the existing `P:` subst drive without spaces; this is a Windows toolchain path issue, not a product defect. The final full regression uses the path-safe runner and is green.

## Day 22 DoD

- Vet search/detail/review consumers have one explicit contract: met.
- Location permission denial does not crash and does not issue a nearby request: met by provider/screen tests.
- Offline/API error and empty states remain recoverable: met by provider/screen tests.
- Day 23 remains the next owner of Vet Finder Map/List feature work: met.

Machine-readable evidence: [day22_qa.json](../../temp/proof/day22_20260716/day22_qa.json).
