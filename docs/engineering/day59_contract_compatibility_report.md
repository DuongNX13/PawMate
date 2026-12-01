# Day 59 API contract compatibility report

Ngày kiểm tra: 2026-07-29  
Nguồn contract: `docs/architecture/pawmate_api_contract_v1.json`

## Kết luận

`PASS — COMPATIBLE IMPLEMENTATION`. Day 59 chỉ chuyển implementation marker
của bốn endpoint từ `planned-day62` sang `implemented-day59`; không đổi path,
HTTP method, owner auth, request/response DTO, status 200, error envelope,
error codes, invalidation hay resource-version semantics.

| Contract ID | Runtime route | Kết quả |
|---|---|---|
| `preferences.notifications.get` | `GET /me/notification-preferences` | PASS |
| `preferences.notifications.update` | `PUT /me/notification-preferences` | PASS |
| `preferences.privacy.get` | `GET /me/privacy-defaults` | PASS |
| `preferences.privacy.update` | `PUT /me/privacy-defaults` | PASS |

## Compatibility checks

- Required request fields và kiểu boolean/integer giữ nguyên; unknown field bị
  từ chối.
- Response luôn `{ data: ... }`, `userId`, `version`, `updatedAt` và các field
  contract; không expose database columns.
- Auth thiếu/sai trả `AUTH_013`/401; version stale trả `PREFERENCE_004`/409;
  payload sai trả `PREFERENCE_002`/400.
- GET tạo safe defaults cho user tồn tại; đây là implementation detail không
  làm thay đổi response shape.
- Mobile API/provider dùng cùng bốn path và gửi `expectedVersion`.

## Consumer impact

Mobile Preferences provider là consumer mới trong Day 59. Các Rescue,
Comment và Adoption Chat public DTO không đổi; rule resolver là dependency
server-side cho các surface này và được kiểm tra độc lập.

## Evidence

- `backend/tests/preference.service.test.ts`
- `backend/tests/preference.routes.test.ts`
- `backend/tests/preference.prisma-repository.test.ts`
- `mobile/test/features/preferences/day59_preference_provider_test.dart`
- `scripts/ci/preferences/day59-contract-compatibility.cjs`
