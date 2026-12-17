# Day 22 - Vet Contract/Location/Map Foundation Test Matrix

Status values: `NOT RUN`, `PASS`, `FAIL`, `BLOCKED`, `SKIPPED-APPROVED`.

| Test ID | Priority | Type/layer | Requirement | Deterministic proof | Status | Evidence |
|---|---|---|---|---|---|---|
| D22-VET-001 | P0 | Backend/API contract | Canonical `vetId` is emitted with equal legacy `id`; list/detail DTOs remain stable. | Search, nearby and detail response assertions | PASS | `backend/tests/vet.routes.test.ts`; focused backend 23/23 |
| D22-VET-002 | P0 | Backend/API contract | `pageInfo` is emitted with `nextCursor`, `hasMore`, `limit`; legacy `pagination` remains available. | Search, nearby and review-list envelope assertions | PASS | `backend/tests/vet.routes.test.ts`, `backend/tests/review.routes.test.ts` |
| D22-VET-003 | P0 | Backend validation | Search/filter/sort and nearby location/radius invalid values return field-level `400 VET_001`. | Existing invalid query matrix plus contract foundation tests | PASS | `backend/tests/vet.routes.test.ts` |
| D22-VET-004 | P0 | Mobile DTO contract | Flutter prefers canonical `vetId`/`pageInfo` and falls back to legacy `id`/`pagination`. | Two parser compatibility tests; existing `.id` callers compile | PASS | `mobile/test/features/vets/vet_contract_test.dart` |
| D22-VET-005 | P0 | Location/provider | Permission denied and disabled service do not crash or call nearby; timeout/unknown uses fallback center. | Provider state/fake-location matrix | PASS | `mobile/test/features/vets/vet_map_provider_test.dart` |
| D22-VET-006 | P1 | Map/list state/actions | Shared map state, filters, empty/error/retry, marker/detail and call/directions callbacks remain coherent. | Map/screen widget tests, large-text checks | PASS | `mobile/test/features/vets/vet_map_screen_test.dart`, `vet_screens_test.dart` |
| D22-VET-007 | P1 | Contract artifact | OpenAPI, machine contract and source anchors parse and stay linked. | YAML parse, ref walk, JSON parse, dedicated Jest invariant test | PASS | `day22_contract_validation.md`, `backend/tests/vet.contract.test.ts` |
| D22-VET-008 | P1 | Regression | Day 22 changes do not regress other modules. | Full backend and mobile suites | PASS | Backend 18/95; mobile 228 + 1 approved skip |

## Boundary notes

- Real Android intent launch for `tel:`/maps is not claimed in Day 22; automated URL/callback behavior is covered and device-intent capture remains a later QA surface.
- Map marker density, list/map visual parity and Vet Finder feature screenshots remain Day 23-25 scope.
