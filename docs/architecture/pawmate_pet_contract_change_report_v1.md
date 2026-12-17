# PawMate Pet Contract Change Report - Day 17

Verdict: `BREAKING_CHANGE_INTENTIONAL_AND_MIGRATED`

## Changes

| Surface | Previous behavior | Day 17 behavior | Consumer action |
|---|---|---|---|
| Create required fields | `name/species/gender` | `name/species/breed/color` | P1-06 and integration fixtures send breed/color; gender is server-defaulted. |
| Species | dog/cat/bird/rabbit/other | dog/cat/other | UI tabs and server validation now match SRS item 3. |
| Optional date/weight | Mobile fabricated fallback values | Preserve `null` | Detail/list render “Chưa cập nhật”. |
| Microchip | Inconsistent owner/global check | Global uniqueness when present | Database `@unique` and service use the same rule. |
| Photo request | Metadata could succeed without bytes | Valid base64 bytes required; max 5 MB | Mobile sends encoded file bytes. |
| Photo response | Direct `{ avatarUrl, pet }` assumption | `{ data: { avatarUrl, pet } }` | Mobile parser and route tests updated. |
| Photo storage failure | Could publish a URL for missing file | `PET_015/503`; no avatar mutation | Keep profile and draft, show retry path. |
| Missing auth on mobile | Local sample pets | `AUTH_REQUIRED/401` | UI must use loading/error/empty states, never production fixtures. |

## Compatibility and rollout

- Old clients that create pets without `breed/color` now receive field-level `400` errors. This is intentional because the v0.27 SRS marks both fields required.
- No destructive database migration is required: existing nullable `breed/color/dob/weight` columns remain readable for legacy rows. API writes enforce the stronger contract.
- The Prisma microchip column is already globally unique; the service check now matches that database constraint.
- Pet photo upload is two-step. A profile may exist without a photo after a partial failure; this is an accepted state and not rolled back.

## Verification

- Backend: `tests/pet.routes.test.ts`, `tests/pet.service.contract.test.ts`.
- Mobile: `test/features/pets/pet_profile_contract_test.dart`, `test/features/pets/pet_list_provider_test.dart`, `test/features/pets/pet_navigation_test.dart`.
- Contract: `docs/architecture/openapi.phase1.yaml`, `docs/architecture/pet_profile_data_contract.md`, `docs/architecture/pawmate_pet_domain_api_provider_contract_v1.json`.
