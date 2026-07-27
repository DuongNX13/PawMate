# Day 47 — Rescue interaction defect ledger

Ngày: 2026-07-27

## RC-D47-001 — Stale status version vẫn cho phép gửi lại

- Severity: **P1**
- Type: product concurrency/UX safety
- Status: **CLOSED — Day 48**
- Reproduction:
  1. Owner xác nhận thú cưng đã an toàn.
  2. API trả `RESCUE_011 / 409` vì một thiết bị khác đã đổi version.
  3. State đặt `needsRefresh=true`.
  4. Quan sát `canSubmit` vẫn bằng `true`.
- Expected: CTA bị khóa cho tới khi detail được tải lại; không gửi lại
  `expectedVersion` cũ.
- Actual: `canSubmit` chỉ kiểm tra confirmation/submitting nên cho phép blind
  retry.
- Impact: backend vẫn ngăn overwrite nên chưa có data loss quan sát được,
  nhưng owner có thể lặp request stale và bị kẹt trong UX không an toàn.
- First-failure:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-154838-ce897793.raw.txt`.
- Required Day 48 fix: đưa `needsRefresh` vào submit guard ở cả state và
  notifier, giữ CTA disabled đến khi detail refresh; focused + module + full
  retest.
- Resolution: `canSubmit` và direct `submit()` đều fail-closed khi
  `needsRefresh=true`; checkbox bị khóa, `prepareForRefresh()` xóa confirmation
  và pending idempotency key trước khi refetch. Unit/widget và Android API 34
  conflict → refresh → success journey PASS.

## RC-D47-002 — Rescue route expectation chưa nhận detail.version

- Severity: **P1 test/contract gate**
- Type: regression-test contract drift; runtime response đúng contract Day 46
- Status: **CLOSED — Day 48**
- Reproduction: chạy `tests/rescue.routes.test.ts`; response detail có
  `version: 1`, exact expected object chưa có trường này.
- Expected: route test khóa trường `version` là số nguyên dương theo contract
  optimistic concurrency Day 46.
- Actual: một exact-object assertion cũ làm targeted và full backend đỏ.
- Impact: không phải lỗi response sản phẩm, nhưng full regression/gate không
  thể PASS.
- First-failure:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-154917-306ca57e.raw.txt`.
- Required Day 48 fix: cập nhật đúng expectation hiện có; không đổi response
  runtime hoặc mở rộng backend scope.
- Resolution: exact route expectation nhận `version: 1`; targeted `41/41` và
  full backend `239 PASS / 8 configured skips / 0 FAIL`.

## Triage

- P0 open: `0`
- P1 open: `0`
- P2/P3 open: `0`
- Test-harness false positives đã đóng: `2` viewport test ban đầu tái sử dụng
  Riverpod root scope; đã teardown scope và xác nhận cả hai viewport PASS.
