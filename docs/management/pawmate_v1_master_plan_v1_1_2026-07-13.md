# PawMate v1.0 Development Master Plan v1.1

Tài liệu liên quan:

- [Roadmap chi tiết Day 1-78](./pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md)
- [Execution Ledger](./pawmate_execution_ledger_v1_1_2026-07-13.md)

## 1. Mục đích

Tài liệu này thay thế kế hoạch 15 ngày trước đây. Kế hoạch mới phản ánh đúng ba điều kiện đã kiểm chứng:

- Chỉ có một người thực thi là Codex; không có Minimax hoặc worker coding song song.
- Phase 1 không phải chỉ thay giao diện. Mỗi màn còn phải được đối chiếu SRS, nối dữ liệu thật, bổ sung state, cập nhật test và chứng minh độ khớp với Figma v0.27.
- Phase 2 cần thêm schema, migration, API, phân quyền, media, notification và test trước khi làm UI.

SRS Phase 1/2 v1.0 là nguồn hành vi sản phẩm. Figma v0.27 là nguồn hình ảnh. Repo và test chạy thật là nguồn trạng thái triển khai.

## 2. Kết luận ước lượng

Kế hoạch 15 ngày là không khả thi nếu giữ đầy đủ 32 màn, state coverage, 50 impact, backend migration, bốn viewport đại diện, accessibility và regression.

Baseline mới:

| Hạng mục | Số ngày thực thi |
|---|---:|
| Day 1-5 đã trôi qua, còn hạng mục phải đóng lại | 5 ngày lịch sử |
| Sửa nền, khóa contract và quality gate nền tảng | 7 ngày |
| Phase 1 build/test/fix theo bốn cụm chức năng | 18 ngày |
| Phase 1 visual, regression, fix và sign-off | 3 ngày |
| Phase 2 Rescue build/test/fix | 16 ngày |
| Phase 2 Adoption build/test/fix | 9 ngày |
| Phase 2 Health/Preferences/Privacy build/test/fix và sign-off | 6 ngày |
| Testcase, Android Emulator, cross-phase, non-functional và release | 14 ngày |
| Tổng baseline | 78 ngày |
| Còn lại từ sau Day 5 | 73 ngày |

Giữ thêm tối đa 8 ngày dự phòng có điều kiện. Dự báo thực tế từ trạng thái hiện tại là 73-81 ngày làm việc, không phải 10 ngày còn lại của kế hoạch cũ. Các ngày QA và stabilization đã nằm trong baseline, không tính là buffer. Phase 2 được cấp nhiều thời gian hơn Phase 1 vì phải xây mới cả persistence/API và UI. Android testing vẫn là stage riêng để lỗi build, permission và runtime không bị phát hiện quá muộn.

Ngày trong tài liệu là một work package có Definition of Done, không phải cam kết hoàn tất bằng mọi giá trong một ngày lịch. Nếu một gate chưa đạt, ngày kế tiếp không được tự động mở.

## 3. Nguồn và trạng thái hiện tại

### 3.1 Nguồn khóa

- Phase 1 SRS: `docs/product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx`.
- Phase 2 SRS: `docs/product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx`.
- Figma: PawMate Native Editable Rebuild v0.27.
- Design rules: `docs/design/day1_design_system.md`.

### 3.2 Quy mô phải trace

- 16 screen sheets Phase 1.
- 16 screen sheets Phase 2.
- 24 state IDs dùng chung trong mỗi SRS.
- 22 impact rows Phase 1 và 28 impact rows Phase 2.
- Bottom navigation cố định: `Home / Vet / Health / Rescue / Profile`.

### 3.3 Bằng chứng repo ngày 13-07-2026

- Worktree có 257 entries thay đổi: 85 tracked và 172 untracked. Mọi thay đổi tiếp theo phải tránh ghi đè hoặc coi toàn bộ là final.
- Flutter analyze pass.
- Flutter test pass 82 tests.
- Backend test pass 16 suites / 74 tests.
- Backend build và lint pass.
- Test xanh hiện tại chỉ chứng minh không có regression theo test đang có; chưa chứng minh UI đạt Figma hoặc Phase 2 đã được triển khai.

## 4. Rebaseline Day 1-5

| Slice | Trạng thái | Kết luận |
|---|---|---|
| Day 1 - Source lock/audit | PASS (CLOSED BY DAY 6) | Đã có `source_lock`, `dirty_worktree_audit`, `repo_inventory` và manifest phân loại worktree. Figma live metadata thuộc visual gate Day 9. |
| Day 2 - Reuse audit | PASS WITH NOTES | Có reuse audit, test impact và blocker report. |
| Day 3 - Contract/navigation/state | PASS (CLOSED BY DAY 7-8) | Day 7 khóa API/data; Day 8 khóa navigation, 38 shared state, permission và traceability 32 màn/50 Impact ID. |
| Day 4 - Design system/app shell | PARTIAL | Có nhiều code và test, nhưng token lệch, primitive chưa đủ, feature còn tự dùng Material widgets, visual proof chưa phải golden diff. |
| Day 5A - Auth/Onboarding | PARTIAL | P1-01 đến P1-04 có code/test/proof, nhưng OTP resend/expiry, secure storage adapter và visual fidelity chưa đóng. |
| Day 5B - Phase 2 contract artifact | CONTRACT LOCKED; IMPLEMENTATION NOT STARTED | Contract đã được chuẩn hóa ở Day 7-8; schema/API/persistence Phase 2 bắt đầu từ Day 34. |

Không được báo Day 1-5 hoàn thành toàn bộ: Day 4 và Day 5A vẫn còn nợ implementation/visual. Day 6-12 đóng các khoản nợ nền theo gate trước khi tiếp tục feature.

## 5. Nguyên tắc thực thi

1. Mỗi Day chỉ có một scope chính và một owner là Codex.
2. Không tái sử dụng nhãn Day cho scope khác. Scope đổi phải ghi `deviation` vào execution ledger trước khi làm.
3. Mỗi màn bắt đầu bằng đối chiếu SRS item, Impact ID, state IDs, Figma frame và code hiện tại.
4. Code hiện có chỉ được giữ sau khi chứng minh phù hợp; không rewrite mù và không giữ chỉ vì test cũ đang pass.
5. Backend contract và persistence phải có trước UI Phase 2 phụ thuộc dữ liệu.
6. Không dùng in-memory service như đường tắt production cho Rescue/Adoption.
7. Mỗi màn phải có test hành vi. Màn quan trọng phải có ảnh 390 và visual comparison thật.
8. Viewport 360/412/430 dùng cho nhóm đại diện: Home/app shell, form dài, detail fixed CTA, map bottom sheet, comment/chat, error/empty.
9. Mỗi Day cập nhật traceability và evidence index trước khi xin sign-off.
10. Không chuyển stage nếu còn P0 hoặc P1 chưa có quyết định chấp nhận rõ.
11. Mỗi cụm chức năng bắt buộc chạy vòng `Build -> Feature Test -> Fix/Verify/Integration -> Gate`; không dồn toàn bộ kiểm thử về cuối phase.
12. Ngày build vẫn phải có focused unit/widget/API test. Ngày Feature Test không triển khai feature mới; mục tiêu là tìm lỗi độc lập trên toàn cụm.
13. Ngày Fix/Verify/Integration chỉ sửa defect đã ghi nhận, thêm regression test, chạy focused retest rồi module integration test. Nếu không có defect P0/P1, thời gian còn lại dùng cho negative, state, visual, coverage và evidence; không mượn sang feature kế tiếp.
14. Chỉ mở cụm tiếp theo khi P0 = 0, P1 = 0 hoặc có chấp nhận rủi ro bằng văn bản; P2/P3 phải có owner và Day retest.

## 6. Kiến trúc và contract phải khóa

### 6.1 Shared domain

- Existing: auth session, user, pet, vet, review, health record, reminder, notification.
- New: lost case, lost case media, comment/discussion, adoption listing, adoption request, shelter chat, notification preference, privacy default.

### 6.2 Quyết định còn mở phải đóng ở Day 7-8

- Public read hay authenticated read đối với Rescue/Adoption listing.
- Canonical identifier cho adoption request là `listingId`, không trộn `petId`.
- Request/response DTO, status code, error envelope và validation.
- Pagination, sorting/filtering và cache invalidation.
- Duplicate/idempotency semantics cho post lost case, comment, status, adoption request và chat.
- Media upload/storage, metadata privacy, giới hạn file và failure recovery.
- Owner-only lost status; chat participant-only; preference/privacy owner-only.
- Notification event và deep-link target cho các thay đổi xuyên module.

### 6.3 State ownership

- `auth_session`: app scope.
- `selected_pet`: pet/health scope, có impact Home và Profile.
- `clinic_search_filter`: Vet scope, phải giữ khi back/map-list switch.
- `lost_case_filter` và draft: Rescue scope, draft không mất khi network fail.
- `adoption_request_status`: Adoption scope, chống duplicate pending request.
- `notification_count`: app shell + notification scope.
- `privacy_defaults`: Profile scope nhưng áp dụng vào Rescue comment/chat/create form.

## 7. Stage gates

| Gate | Sau Day | Điều kiện bắt buộc |
|---|---:|---|
| G0 - Source/ledger locked | 6 | Worktree được phân loại; Day 1-5 có evidence và trạng thái thật. |
| G1 - Contract locked | 8 | Không còn route/ID/auth/DTO mơ hồ; traceability skeleton đủ 50 impact rows. |
| G2 - UI foundation ready | 12 | Token/primitives/app shell đã qua feature test, defect fix, integration và visual harness diff thật. |
| G3 - Auth accepted | 16 | P1-01..P1-04 qua functional test, auth integration, defect retest và visual proof. |
| G3A - Pet/Home/Profile accepted | 21 | P1-05/P1-06/P1-07/P1-16 và shared selected-pet state pass integration. |
| G3B - Vet accepted | 26 | P1-08..P1-11, location/map/call/review và back-state pass. |
| G3C - Health accepted | 30 | P1-12..P1-15, reminder/notification/deep-link và Home impact pass. |
| G4 - Phase 1 accepted | 33 | 16 màn Phase 1, states và impact regression đạt; không còn P0/P1 chưa xử lý. |
| G5A - Rescue backend accepted | 38 | Rescue migration/read/write/media/comment/status contract pass. |
| G5B - Rescue core UI accepted | 43 | List/create/detail, draft và owner/viewer variants pass. |
| G5 - Rescue accepted | 49 | Rescue map/comment/status/discussion pass end-to-end và full regression. |
| G6A - Adoption backend accepted | 53 | Listing/request/chat migration/API/permission pass. |
| G6 - Adoption accepted | 58 | Swipe/profile/request/chat persistence và permission pass. |
| G7A - Settings accepted | 63 | Health Hub, preferences, privacy defaults và Profile Controls pass propagation. |
| G7 - Phase 2 accepted | 64 | 16 màn Phase 2 + 28 impact rows pass regression. |
| G8 - Release candidate | 78 | Android build/emulator, fix/retest loops, full regression, viewports, accessibility, performance và known issues đạt chuẩn. |

## 8. Test và QA strategy

Mỗi vertical slice áp dụng ba lớp kiểm soát liên tiếp:

1. **Build day:** test-first hoặc focused regression test cho behavior đang sửa; chạy focused suite trước rồi nearest broader suite.
2. **Feature Test day:** freeze scope, chạy functional/negative/state/permission/visual/API integration cho toàn cụm, tạo defect có severity và evidence.
3. **Fix/Verify/Integration day:** sửa theo severity, thêm regression test, retest defect, chạy integration với module đã hoàn thành và chỉ sign-off khi đạt exit criteria.

Regression cuối Phase 1, Phase 2 và release vẫn bắt buộc; các gate này không thay thế testing theo cụm.

### 8.1 Unit

- Validation, mapper, repository/service logic, state transitions, permission decisions.
- OTP timer/resend/expiry; draft preservation; duplicate adoption request; owner-only status.

### 8.2 Integration/API

- Prisma repository + service + Fastify route với database test hoặc transaction-isolated database.
- Kiểm tra request/response/status/error envelope và side effects.
- Không coi test đọc JSON contract là bằng chứng API đã chạy.

### 8.3 Flutter widget/provider

- Shared primitives và app shell.
- Mỗi screen có interaction/state test tương ứng SRS item quan trọng.
- Cross-provider invalidation theo Impact_Matrix.

### 8.4 Visual

- Golden/reference diff cho 390 thay vì chỉ chụp file và kiểm tra kích thước.
- Critical bounds: top bar, bottom nav, CTA, input, status chip và map sheet.
- Long Vietnamese text, image crop, button alignment, loading/empty/error.

### 8.5 End-to-end

- Auth -> Home -> Pet -> Vet -> Health -> Profile.
- Rescue create -> detail -> comment -> owner status -> map/list sync.
- Adoption swipe -> profile/request -> submitted -> chat.
- Preference/privacy save -> affected create/comment/chat behavior.

### 8.6 Android build và Emulator QA

- Viết testcase chi tiết trước khi chạy Emulator. Mỗi testcase có Test ID, SRS sheet/item, Impact ID, State ID, priority, precondition, test data, steps, expected result, actual result, build SHA, emulator profile, status, evidence và defect ID.
- Day 66 audit Android SDK/AVD đang cài thật rồi mới chốt API level; không đoán trước image chưa tồn tại trên máy.
- Build/install proof tối thiểu: `flutter doctor -v`, debug APK build, `adb install -r`, app launch và critical smoke.
- Chạy functional regression Phase 1 và Phase 2 tách ngày, sau mỗi ngày có một ngày fix/retest riêng để failure có owner và bằng chứng đóng lỗi rõ.
- Chạy Android-specific edge cases: permission deny/revoke, offline, app background/resume, process restart, keyboard/inset, image/video picker, location/map và notification deep link.
- Release proof: APK và AAB release nếu signing/config sẵn sàng. Nếu thiếu signing credential, ghi `BLOCKED_RELEASE_SIGNING`; không báo release pass bằng debug build.
- Lưu screenshot, logcat, build output, testcase result và defect evidence theo build SHA/emulator profile.

## 9. Dự phòng có điều kiện

Tối đa 8 ngày dự phòng, chỉ kích hoạt khi có bằng chứng blocker:

| Buffer | Dùng khi |
|---|---|
| C1 | Prisma migration/seed/rollback cần sửa thêm. |
| C2 | Location/map platform behavior không ổn định. |
| C3 | Media upload/storage/privacy phát sinh contract hoặc runtime issue. |
| C4 | Visual fidelity/typography dài cần chỉnh nhiều hơn một ngày. |
| C5 | Auth/session/OTP khác biệt thiết bị hoặc secure storage. |
| C6 | E2E flaky hoặc môi trường test không tái lập. |
| C7 | Performance/memory/image/map cần tối ưu. |
| C8 | Release blocker P0/P1 sau regression cuối. |

Buffer không được dùng để che việc chưa đạt DoD. Khi kích hoạt phải ghi lý do, evidence và tác động ETA vào execution ledger.

## 10. Artifact chuẩn

- [Execution Ledger](./pawmate_execution_ledger_v1_1_2026-07-13.md).
- [Roadmap chi tiết Day 1-78](./pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md).
- Source lock (dự kiến): `docs/engineering/pawmate_source_lock_v1.md`.
- API contract (dự kiến): `docs/architecture/pawmate_api_contract_v1.md`.
- State, navigation và permission (dự kiến): `docs/architecture/pawmate_state_navigation_permission_v1.md`.
- Traceability matrix (dự kiến): `docs/qa/pawmate_traceability_matrix_v1.csv`.
- Visual evidence index (dự kiến): `docs/qa/pawmate_visual_evidence_index_v1.md`.
- Phase 1 regression report (dự kiến): `docs/qa/pawmate_phase1_regression_report_v1.md`.
- Phase 2 regression report (dự kiến): `docs/qa/pawmate_phase2_regression_report_v1.md`.
- Android detailed testcases (dự kiến): `docs/qa/pawmate_android_test_cases_v1.xlsx`.
- Android Emulator test report (dự kiến): `docs/qa/pawmate_android_emulator_test_report_v1.md`.
- Release readiness (dự kiến): `docs/qa/pawmate_release_readiness_v1.md`.

## 11. Next best step

Bắt đầu Day 6, không bắt đầu thêm màn mới:

1. Phân loại 257 worktree entries và khóa source hiện tại.
2. Lập execution ledger Day 1-5.
3. Xác định artifact nào là source, experiment, generated proof hoặc cần loại khỏi integration set.
4. Chạy lại baseline gates nếu worktree thay đổi trong quá trình audit.
5. Chỉ mở Day 7 sau khi G0 được ký `PASS`.
