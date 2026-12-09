# PawMate Day 22 Vet Contract Foundation

Updated: `2026-07-16`

## Scope and source of truth

Day 22 is a `BUILD` day whose goal is to lock the Vet contract before Day 23 UI feature work. The live Fastify route, backend service types, Flutter parser/provider and the machine contract are checked together. Day 23 owns Vet Finder Map/List feature polish; Day 22 owns the stable DTO, pagination compatibility, location failure states and side-effect boundaries.

Sources:

- [Machine API contract](./pawmate_api_contract_v1.json)
- [Vet foundation machine contract](./pawmate_vet_contract_foundation_v1.json)
- [OpenAPI](./openapi.phase1.yaml)
- `backend/src/routes/vets.ts`
- `backend/src/services/vets/vet-service.ts`
- `mobile/lib/features/vets/domain/vet_models.dart`
- `mobile/lib/features/vets/application/vet_map_provider.dart`

## Canonical public read endpoints

All read endpoints below are public and return the shared error envelope `{ success:false, error:{code,message,field?}, requestId }` on failure.

| Endpoint | Query/path contract | Success |
|---|---|---|
| `GET /vets/search` | `q`, `city`, `district`, `is24h`, `isOpenNow`, `minRating` 1-5, `sort=curated\|rating-desc\|name-asc`, `cursor`, `limit` 1-50 (default 20) | `200 VetListResponse` |
| `GET /vets/nearby` | required `lat` 8-24 and `lng` 102-110; `radius` in meters 1000-10000 (default 3000); optional `is24h`, `isOpenNow`, `minRating`, `cursor`, `limit` | `200 VetListResponse` |
| `GET /vets/:vetId` | `vetId` is a non-empty seed/external identifier; UUID is not required | `200 VetDetailResponse`, `404 VET_002` |
| `GET /vets/:vetId/reviews` | `sort=newest\|helpful\|rating-desc\|rating-asc`, `cursor`, `limit` 1-50 (default 20) | `200 VetReviewListResponse` |

Invalid query values return `400 VET_001` with a field name. Missing or out-of-range location values never reach the nearby service.

## DTO and compatibility envelope

### Vet summary/detail

- `vetId` is the canonical public identifier.
- `id` is emitted as a compatibility alias for existing Flutter/navigation callers and must equal `vetId`.
- Summary fields: `name`, `city`, `district`, `address`, `phone`, `services`, `seedRank`, `reviewCount`, `readyForMap`; optional `summary`, `averageRating`, `is24h`, `isOpen`, `latitude`, `longitude`, `distanceMeters`.
- Detail adds `website`, `openHours`, `photoUrls` and source attribution (`url`, `list`, `priorityTier`, `enrichmentStatus`, `selectionReason`).
- Coordinates are nullable for directory records that are not map-ready. A map marker is rendered only when `readyForMap=true` and both coordinates are present.

### Pagination migration

Every list response carries the target `pageInfo` and the old `pagination` alias during the migration window:

```json
{
  "pageInfo": { "nextCursor": null, "hasMore": false, "limit": 20 },
  "pagination": { "total": 0, "limit": 20 }
}
```

Flutter reads `pageInfo` first and falls back to `pagination`, so old cached/proxy responses remain usable. The backend keeps `pagination.total` for existing list consumers.

## Location and map/list state foundation

`VetMapState` owns `center`, `items`, `radiusMeters` (default 3000), `only24h`, `openNow`, `minRating`, `status`, `message` and `hasLoadedAtLeastOnce`.

| Location/API condition | State | Nearby request |
|---|---|---|
| Permission denied or denied forever | `permissionDenied` | No request; show recovery message, no crash |
| Device location service disabled | `locationServicesDisabled` | No request; show recovery message, no crash |
| Location timeout/unknown error | Use existing center or Hanoi fallback `21.0278,105.8342` | Continue with nearby request |
| Nearby API returns no rows | `empty` | Keep center and active filters |
| Nearby API/network failure | `error` | Clear items and expose retry |
| Nearby rows returned | `ready` | Render only map-ready coordinates as markers; list remains the same source |

## Call and directions boundaries

- Call is a client-side `tel:` action after sanitizing to digits and `+`; no backend mutation.
- Directions use coordinates when available, otherwise the address query. Android fallback order is Google navigation, Google Maps HTTPS, then Waze; unsupported intent is surfaced as a recoverable UI message.
- Day 22 locks these side-effect boundaries; Day 23 owns marker/card/list visual behavior.

## Verification mapping

- Backend route/service: `backend/tests/vet.routes.test.ts`, `backend/tests/phase1.integration.test.ts`.
- Review route/status: `backend/tests/review.routes.test.ts`.
- Mobile DTO compatibility: `mobile/test/features/vets/vet_contract_test.dart`.
- Location permission/offline fallback: `mobile/test/features/vets/vet_map_provider_test.dart`.
- Map/list state and actions: `mobile/test/features/vets/vet_map_screen_test.dart`, `mobile/test/features/vets/vet_screens_test.dart`.

Day 22 does not claim map provider rendering, marker density or full Vet Finder/List visual sign-off; those remain Day 23-25 scope.
