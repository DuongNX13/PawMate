# PawMate Day 8 Navigation, State, Permission And Traceability Status

## 1. Kết luận

- Trạng thái: `PASS` cho Gate G1 ở mức **implementation contract**.
- Phạm vi đã khóa: 32 màn, 50 Impact ID, 24 State Coverage ID, 38 canonical shared state và 25 flow edge.
- Day 8 không triển khai UI, route guard hoặc Phase 2 production code. Những drift giữa contract và code hiện tại được ghi rõ bên dưới và có Day xử lý cụ thể.
- SRS Phase 1/2 v1.0 vẫn là product source of truth; API/data contract Day 7 là endpoint/DTO source of truth.

## 2. Artifact bàn giao

| Artifact | Vai trò |
|---|---|
| [Navigation/state/permission contract](../architecture/pawmate_state_navigation_permission_v1.md) | Handoff đọc bởi BA/dev/QA |
| [Machine-readable contract](../architecture/pawmate_state_navigation_permission_v1.json) | Nguồn cho validator và automation |
| [Impact traceability matrix](../qa/pawmate_traceability_matrix_v1.csv) | 50/50 Impact ID với source, target, trigger, data, permission, fallback, API và planned test |
| [Screen-state traceability](../qa/pawmate_screen_state_traceability_v1.csv) | 32/32 màn với route, module, state, impact và access |
| [Gate G1 QA](../../temp/proof/day8_20260713/day8_g1_qa.json) | Kết quả validator deterministic 20/20 |

## 3. Quyết định đã khóa

1. App shell giữ đúng `Home / Vet / Health / Rescue / Profile`.
2. Canonical root lần lượt là `/pets`, `/vets/map`, `/health`, `/rescue`, `/profile`.
3. `/community` không có màn trong SRS: deprecate và redirect compatibility về `/pets` ở Day 10; không tạo Community screen mới.
4. Adoption là subflow từ Home, không thay đổi năm tab app shell.
5. Top-level dùng `go`; detail/form/task dùng `push/pop`; write chỉ điều hướng sau server success và failure phải giữ draft.
6. Route authenticated thiếu session phải về `/auth/login?returnTo=<encoded-route>`.
7. Quyền owner và participant phải được backend xác minh; ẩn CTA chỉ là lớp UX, không thay thế authorization.
8. Public Rescue read chỉ dùng DTO đã sanitize; số nhà, contact riêng tư và media chưa duyệt không được xuất hiện.
9. State catalog đã chốt owner, lifetime, persistence, invalidation và draft rule cho các domain Auth, Pet, Vet, Health, Rescue, Adoption, Notification, Privacy/Profile.

## 4. Drift code hiện tại và Day đóng

| Drift | Mức độ | Day xử lý | Điều kiện đóng |
|---|---|---:|---|
| Bottom nav Vet hiện đi `/vets/list`, contract chốt `/vets/map` | P1 | 10 | Route, nav test và back-stack proof cùng pass |
| Route `/community` vẫn là placeholder | P1 | 10 | Redirect `/community -> /pets`; không còn caller/test cũ bị vỡ |
| GoRouter chưa có central auth redirect/`returnTo` | P1 | 10, 13-16 | Guard test cho guest/auth/expired session pass |
| `selected_pet` còn screen-local | P1 | 17 | Shared owner tồn tại, đổi tab không mất lựa chọn, account switch invalidates |
| Vet search/filter bị chia giữa provider và local state | P1 | 22 | Map/list/detail round trip giữ query/filter/location |
| Rescue hiện chỉ là spike | P1 | 34-49 | Schema/API/UI/owner-viewer integration và G5C pass |
| Adoption/Chat/Privacy/Preference chưa có production owner | P1 | 50-64 | Từng module qua build-test-fix gate tương ứng |
| Account/security/shelter subflow từ P2-16 nằm ngoài 32 màn v1 | P2 | Sau v1 hoặc change request | Scope/route/SRS mới được phê duyệt; không tự tạo route trong v1 |

Các drift này không còn mơ hồ về quyết định hoặc owner. Chúng chưa được coi là implementation đã hoàn thành.

## 5. Verification

| Gate | Kết quả | Evidence |
|---|---|---|
| Day 8 contract validator | PASS - 20/20 checks | [Log](../../temp/proof/day8_20260713/validator.log), [report](../../temp/proof/day8_20260713/day8_g1_qa.json) |
| Phase 2 API contract test | PASS - 1 suite / 9 tests | [Log](../../temp/proof/day8_20260713/backend_phase2_contract_test.log) |
| Backend regression | PASS - 16 suites / 79 tests | [Log](../../temp/proof/day8_20260713/backend_full_test.log) |
| Backend build | PASS | [Log](../../temp/proof/day8_20260713/backend_build.log) |
| Backend lint | PASS | [Log](../../temp/proof/day8_20260713/backend_lint.log) |
| Production dependency audit | PASS - 0 vulnerabilities | [Report](../../temp/proof/day8_20260713/backend_npm_audit_prod.json) |
| Bottom navigation accessibility | PASS - 3/3 tests | [Log](../../temp/proof/day8_20260713/mobile_bottom_nav_test.log) |
| Mobile regression | PASS - 82/82 tests | [Log](../../temp/proof/day8_20260713/mobile_full_test.log) |
| Flutter analyze | PASS - no issues | [Log](../../temp/proof/day8_20260713/mobile_analyze.log) |

## 6. Gate G1 acceptance

- [x] 32/32 screen có canonical route, nav mode, access, code owner và planned Day.
- [x] 50/50 Impact ID bảo toàn nội dung SRS và có planned test.
- [x] Mọi `day7:*` reference resolve tới endpoint ID trong API contract Day 7.
- [x] Mọi canonical state và fallback State ID resolve được.
- [x] Guest/authenticated/owner/account-owner/chat-participant policy được tách rõ.
- [x] Public Rescue privacy, owner-only status action và participant-only chat có kiểm tra riêng.
- [x] Toàn bộ route hiện tại đã được phân loại thành keep, migrate hoặc deprecate.
- [x] Không còn marker `TBD`, `UNMAPPED`, `undefined`, `NaN` hoặc lỗi UTF-8 trong contract.

## 7. Sign-off và bước tiếp theo

Gate G1 đủ điều kiện `PASS`. Day 3 được đóng hoàn toàn bởi Day 7 (API/data) và Day 8 (navigation/state/permission/traceability).

Next step là Day 9: khóa token, typography và primitive contract từ Figma v0.27 + `docs/design/day1_design_system.md`. Day 9 chưa được phép tự sửa app shell trước khi hoàn tất token/primitive diff và tests.
