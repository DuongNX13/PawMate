# Day 135 — Entry contract: authorization and API validation

## Quyết định được bảo vệ

Day 135 chỉ được mở khi gate Day 134 còn `PASS` đúng hash và denominator route/model của Day 130 vẫn khớp source live. Mọi thay đổi production phải bảo vệ object-, function-, field- và state-level authorization mà không phá API contract hợp lệ.

## Phạm vi

- Backend routes/services/repositories cho pet, health, reminder, notification, vet/review/report, rescue, adoption/request/chat và preferences.
- Authentication context, owner/participant/listing-shelter/worker authorization.
- Request path/query/body validation, pagination/search bounds, DTO allowlist, response/error projection.
- Resource state/race/idempotency và backend feature-flag enforcement nếu surface tồn tại.
- Flutter/API consumer compatibility chỉ để phát hiện contract break; không redesign UI.

Không thuộc Day 135: database grants/RLS/Storage policy (D136), cross-role system acceptance (D137), general media pipeline (D138), mobile data lifecycle (D139–141), production deployment hoặc dữ liệu thật.

## Authorization semantics khóa cho lane

- `Anonymous`: chỉ các route public/optional-auth đã inventory; không private field hoặc write.
- `User A/B`: chỉ own resource, hoặc public projection; caller không được set owner/role/status/verified/server-owned fields.
- `Listing shelter`: quyền shelter được suy ra từ `AdoptionListing.shelterId` và participant role đã persist, không từ role do caller gửi. Không tạo global-admin/shelter claim mới trong Day 135.
- `Participant`: adoption chat/media chỉ khi membership hiện hành được repository xác nhận tại thời điểm request.
- `Worker`: chỉ surface worker đã inventory và phải dùng contract nhận dạng riêng; user bearer thường không được nâng quyền.

Nếu source hoặc SRS đòi một semantics khác, dừng ở `BLOCKED_PRODUCT_DECISION`; không tự nới quyền.

## Allowlist và rollback

- Cho phép sửa có mục tiêu dưới `backend/src`, `backend/tests` và test-only harness Day 135.
- Flutter chỉ sửa khi cần shim tương thích đã chứng minh; không đổi UX/business flow.
- Không đổi Prisma schema/migration, backend dependencies/lockfile, Supabase control plane, route path/method, feature flags hoặc historical gates nếu chưa có deviation riêng.
- Rollback theo từng finding/file từ entry content manifest; không reset dirty worktree và không ghi đè thay đổi ngoài lane.

## Evidence và stop conditions

- Mỗi gap có raw source/route/role/state evidence và regression RED trên pre-fix hoặc controlled mutation, rồi GREEN sau fix.
- Deny phải có DB/outbox/storage side-effect readback khi applicable; valid allow path phải còn qua.
- Error/status/response shape phải được so với current tests/mobile consumers; contract break phải có shim hoặc quyết định riêng.
- `SKIP`, `NOT_RUN`, `INCONCLUSIVE` không được tính PASS.
- Dừng khi route/model denominator drift, permission semantics mơ hồ, cùng failure class lặp sau một correction, cleanup không chắc chắn hoặc cần cloud/production authority mới.

## Entry PASS

1. D134 exit gate/hash PASS.
2. D130 gate và canonical inventory/matrix/case hashes còn nguyên.
3. Current route signature và Prisma model set khớp denominator D130.
4. Source/build/client inputs có content manifest và dirty-state fingerprint.
5. D135-V01..V04, regression, cleanup và exit validator được preregister; D136 vẫn đóng.
