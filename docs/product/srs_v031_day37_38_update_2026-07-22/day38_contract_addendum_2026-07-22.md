# PawMate Day 38 contract addendum — Rescue privacy, dependency and outbox scope

Ngày: 22-07-2026  
Phạm vi: backend Rescue; không thay đổi cloud, mobile Day 39 hoặc lịch sử Day 34–36.

## Quyết định đã khóa

1. **Public location.** Tọa độ công khai được chiếu vào tâm cell xác định kích thước `0.003°` theo cả latitude và longitude. Với vùng seam, miền longitude dùng dạng nửa mở `[-180, 180)` và gộp cell `±179.997..±180` về tâm canonical `-180` để giữ continuity. `privacyRadiusMeters=500` là bound chính sách của độ bất định; không diễn giải là khoảng cách dịch chuyển tối thiểu. Projection phải luôn nằm trong miền WGS-84 hợp lệ, kể cả dateline và biên ±90°.
2. **Address redaction.** `areaLabel` chỉ được tạo từ các segment hành chính an toàn. Segment chứa số nhà/đường/hẻm hoặc token GPS (decimal pair, `lat/lng`, `gps`) bị loại. Khi publish, server tính lại label từ exact private location + formatted address; không tin giá trị `draft.areaLabel` đã lưu.
3. **Contact channel.** `contactChannel` không nằm trong live Rescue list/detail DTO. Đây là deferred product decision; không thêm field giả hoặc claim UI/backend delivery.
4. **Outbox.** Publish, comment và status mutation ghi ba event atomically. Day 38 chỉ chứng minh producer; consumer, claim/lock, retry, acknowledgement và notification delivery nằm ngoài scope.
5. **Dependency.** Day 37 phát hiện `fast-uri` high severity. Day 38 nâng lockfile/package override lên `3.1.4` bằng `npm install --package-lock-only --ignore-scripts --no-audit`; không đổi API/runtime dependency khác. Audit cuối phải ghi `0 vulnerabilities`.

## Files và contract evidence

- `backend/src/services/rescue/rescue-location-privacy.ts`
- `backend/src/features/rescue/persistence/prisma-rescue-repository.ts`
- `backend/tests/rescue.location-privacy.test.ts`
- `backend/tests/rescue.persistence.integration.test.ts`
- `backend/tests/day38.rescue.contract.test.ts`
- `docs/architecture/pawmate_api_contract_v1.json`
- `docs/architecture/pawmate_api_contract_v1.md`
- `docs/qa/phase2/day36_rescue_write_api_test_matrix.md`
- `docs/qa/rescue-backend/day38_api_contract_impact_report.md`

Contract checker report: `docs/qa/rescue-backend/day38_api_contract_impact_report.md` (captured before API documentation/code changes). Route, method, auth mode, envelope and status codes remain unchanged; only privacy semantics and deferred fields are clarified.

## Verification contract

Required before Day 38 sign-off:

- TypeScript build, focused Rescue tests and full backend Jest pass.
- Local PostgreSQL focused persistence proof passes with the clean-chain evidence from Day 37; no remote/Supabase mutation.
- `npm audit --omit=dev --audit-level=high` exits `0` with no vulnerabilities.
- JSON parse and API contract tests pass.
- Evidence manifest records command, exit code, commit/worktree state, SHA-256 and redaction status under `output-evidence/day38/<run>/`.

Until the canonical evidence bundle exists, Day 38 remains `IN PROGRESS` and G5A remains `NOT PASSED`.
