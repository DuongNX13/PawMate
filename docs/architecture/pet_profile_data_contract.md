# PawMate Day 17 Pet Domain/API/Provider Contract

Status: `LOCKED_FOR_P1-05_P1-06_IMPLEMENTATION`

Sources of truth:

- Phase 1 SRS v1.0: sheets `05_Pet_List`, `06_Pet_Form`, `07_Home_Screen`, `16_Profile`, `Impact_Matrix`.
- OpenAPI: `docs/architecture/openapi.phase1.yaml`.
- Backend: `backend/src/services/pets/pet-service.ts`, `backend/src/routes/pets.ts`.
- Mobile: `mobile/lib/features/pets/domain/pet_profile.dart`, `mobile/lib/features/pets/application/pet_list_provider.dart`.

## P1-06 field contract

| SRS item | API field | Rule |
|---|---|---|
| 1. Ảnh thú cưng | `POST /pets/{petId}/photo` | Optional; JPEG/PNG/WEBP; bytes required; max 5 MB. Upload happens after profile save. |
| 2. Tên thú cưng | `name` | Required; trimmed; 1-50 characters. |
| 3. Loài | `species` | Required; `dog`, `cat`, `other`. |
| 4. Giống loài | `breed` | Required; trimmed; 1-80 characters. |
| 5. Ngày sinh | `dob` | Optional; strict `YYYY-MM-DD`; valid calendar date; not in future. |
| 6. Cân nặng | `weight` | Optional; 0.1-99.9 kg. |
| 7. Màu lông | `color` | Required; trimmed; 1-80 characters. |
| 8. Microchip | `microchip` | Optional; max 32; letters, digits, hyphen; globally unique when present. |
| 9. Lưu hồ sơ | create/update endpoint | Owner only; one submit at a time; server ID is authoritative. |
| 10. Back | navigation only | Preserve draft unless user explicitly discards or save succeeds. |

`gender`, `healthStatus`, and `isNeutered` are not visible P1-06 fields. Create omits their default values so the server owns defaults. Update does not overwrite them unless an explicit caller supplies them.

## API behavior

- `GET /pets`: owner-scoped list, never returns hardcoded production fixtures.
- `POST /pets`: requires `name`, `species`, `breed`, `color`; returns `{ data: Pet }`.
- `GET /pets/{petId}`: owner-scoped detail.
- `PUT /pets/{petId}`: validates every supplied field; nullable optional fields clear their stored values.
- `DELETE /pets/{petId}`: owner-scoped soft delete; returns `204`.
- `POST /pets/{petId}/photo`: returns `{ data: { avatarUrl, pet } }`. Storage failure returns `PET_015/503` and must not publish an avatar URL.

Primary errors:

- `PET_001/401`: authentication required.
- `PET_002`, `PET_004`, `PET_008`, `PET_011`-`PET_014`, `PET_016`: field validation.
- `PET_005/404`, `PET_006/403`: missing or non-owned pet.
- `PET_007/409`: duplicate microchip.
- `PET_009/400`: invalid photo bytes/type/size.
- `PET_015/503`: photo storage unavailable.

## Mobile state ownership

- `petListProvider`: session-scoped cache of backend-owned `PetProfile` values.
- `selectedPetIdProvider`: session-scoped selection shared by Home, Health, Reminder, and Profile consumers.
- `petBackendListProvider`: authenticated refresh source; missing token fails closed with `AUTH_REQUIRED`.
- `petFormDraftProvider`: session-scoped draft; retained after validation/network/media failure; cleared only after successful flow completion or explicit discard.

Cache rules:

1. Login/session revision resets list, selection, and draft.
2. List refresh replaces cache and normalizes an invalid selection to the first available pet or `null`.
3. Create uses server `petId`, inserts the returned pet, and selects it.
4. Update replaces only the matching cached pet.
5. Delete removes the pet and selects the first remaining pet or `null`.
6. If profile save succeeds but photo upload fails, keep the created/updated profile, keep the form draft, expose `PetPhotoSaveException`, and refresh from backend.

## Consumer impact

- P1-05 reads list/cache state and routes to P1-06 create/edit or pet detail.
- P1-06 mutates profile and photo, then refreshes P1-05 and P1-07.
- P1-07 uses selected pet for summary/reminder content.
- P1-12/P1-13/P1-14 use selected `petId` for health/reminder operations.
- P1-16 may expose pet/profile management entry but cannot mutate another user's pet.

## Verification evidence

- Backend route/service contract: `backend/tests/pet.routes.test.ts`, `backend/tests/pet.service.contract.test.ts`.
- Mobile model/provider contract: `mobile/test/features/pets/pet_profile_contract_test.dart`, `mobile/test/features/pets/pet_list_provider_test.dart`.
- UI/navigation regression: `mobile/test/features/pets/pet_navigation_test.dart`.
