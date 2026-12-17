# Day 35 - Rescue read API test matrix

Verdict: `PASS` on 2026-07-21.

| Layer | Scenarios proven | Evidence |
|---|---|---|
| Contract | public list/detail markers, Day 36 discussion ownership, defaults, cursor/filter binding, public species and media DTO | `backend/tests/phase2.contract.test.ts` |
| Mapper | required summary/detail fields, `bird/rabbit -> other`, attached public media only, recursive forbidden-field check | `backend/tests/rescue.read.service.test.ts` |
| Service | enum/date/coordinate/radius/sort/limit validation, defaults, opaque cursor, filter mismatch, detail not found | `backend/tests/rescue.read.service.test.ts` |
| Route | anonymous, invalid bearer, valid owner overlay, exact envelope, `no-store`, `Vary`, 400/404/500 sanitization | `backend/tests/rescue.routes.test.ts` |
| Repository unit | typed enum SQL, date/geo filters, tuple keyset, repeatable-read transaction, media query, detail/absent | `backend/tests/rescue.read.repository.test.ts` |
| PostgreSQL integration | status/species/date, radius/distance, recent and distance pagination, soft-delete, media, private-location exclusion | `backend/tests/rescue.read.persistence.integration.test.ts` |
| Query plan | public recent/status/species/species+status partial indexes, date bounds, tuple seek, GiST eligibility | `output-evidence/day35/day35-local-query-plan-reaudit-20260721.md` |
| Cloud | table/enums present, patch success, four indexes valid/ready/partial | `output-evidence/day35/day35-cloud-index-*-browser-use-20260721.png` |

## Required privacy assertions

- No `ownerUserId`, `sourceDraftId`, `privateLocation`, exact coordinates, phone, `contactPreference`, `storageKey`, `sha256`, media owner or linkage identifiers in public DTOs.
- Anonymous and invalid-token requests cannot receive viewer-specific permissions.
- `canViewPrivateContact` is always false on these Day 35 public endpoints.
- The repository does not join `rescue_case_private_locations` for list/detail.

## Gate totals

- Full backend: 22/22 runnable suites and 131/131 runnable tests PASS.
- Real local Rescue DB: 4 suites and 14 tests PASS.
- Production dependency audit: 0 vulnerabilities.
- P0/P1 after fix/re-review: 0/0.

No Day 35 blocker remains.
