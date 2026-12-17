# Day 38 API contract impact report

Ngày: 2026-07-22
Checker: `api-contract-checker`
Scope: privacy projection, contact contract clarification, outbox semantics; không đổi route/status/envelope.

## Baseline contract

Evidence hiện hành:

- `backend/src/routes/rescue.ts:81-114`: `GET /rescue/cases` và `GET /rescue/cases/:caseId` public, bearer tùy chọn; invalid optional bearer được đối xử như anonymous.
- `backend/src/services/rescue/rescue-read-mapper.ts:25-30,94-112`: public location gồm `areaLabel`, `approximateLatitude`, `approximateLongitude`, `privacyRadiusMeters`; không có `contactChannel`.
- `docs/product/srs_v031_day37_38_update_2026-07-22/SRS_UPDATE_CONTRACT.md:179-206`: public read + optional bearer; privacy radius và `contactChannel` là hai drift phải resolve.
- Day 37 frozen source trong `output-evidence/day37/final-20260722-1510/coverage/lcov-report/`: projection cũ làm tròn 3 chữ số thập phân và lưu radius 500; đây là baseline trước fix, không phải source Day 38 hiện tại.
- `backend/src/features/rescue/persistence/prisma-rescue-repository.ts:903-910,1061-1068,1223-1230`: outbox event được tạo atomically bởi producer; không có consumer/claim/delivery worker trong scope hiện tại.

## Proposed Day 38 delta

| Contract surface | Old | New | Classification | Mitigation/consumer impact |
|---|---|---|---|---|
| `GET /rescue/cases*` paths/methods | unchanged | unchanged | Compatible | Existing clients continue to work. |
| Auth | public + optional bearer | unchanged | Compatible | No auth requirement added. |
| Public location types | two numbers + `privacyRadiusMeters:number` | same wire types; numbers become deterministic 500 m uncertainty-cell center | **Risky semantic clarification**, not wire-breaking | Add contract note and focused geospatial tests; clients must not treat point as exact. |
| `privacyRadiusMeters` meaning | ambiguous “500 m” | policy uncertainty radius; no claim that displacement is >=500 m | Compatible type / clarified meaning | Add SRS/API note; no field rename. |
| `contactChannel` | mentioned by draft SRS, absent from live public mapper | remains absent from public read DTO and no public contact CTA | Compatible live behavior; resolves drift by narrowing scope | Do not add field; add explicit deferred contract note. |
| Outbox | atomic event producer exists | producer-only; delivery consumer/notification guarantee out of scope | Compatible; scope clarification | Add explicit `deliveryStatus=UNPROCESSED` operational note; no false delivery claim. |
| Status codes/envelope/pagination | existing | unchanged | Compatible | Rerun route/contract suites. |

## Required tests before G5A

- Exact location never appears in public DTO.
- Published cases from two coordinates in one `0.003°` quantization cell map to the same deterministic center.
- Projected center is never farther than the configured 500 m uncertainty bound.
- Cell boundary and longitude/latitude conversion cases are deterministic.
- Public DTO has no `contactChannel` and no private contact fields.
- Publish/comment/status create one durable outbox producer event atomically; no test claims consumer delivery.
- Existing route, auth, error-envelope and pagination tests remain green.

## Decision

The delta is safe to implement without versioning because no endpoint, field name, type, status, auth requirement or envelope is removed/added. The location semantic clarification is documented as a risky-but-compatible behavior change and has technical proof under `output-evidence/day38/final-20260722-1533/`; Product/BA approval remains mandatory before G5A. `contactChannel` is explicitly deferred rather than silently exposed.
