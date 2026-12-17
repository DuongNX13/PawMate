# PawMate v1.0 Roadmap Theo Day v1.1

## Quy ước

- SRS Phase 1/2 v1.0 là product source of truth.
- Figma v0.27 là visual source of truth.
- Codex là người duy nhất lập trình, review, chạy test và QA.
- Mỗi Day là một work package. Trạng thái hợp lệ: `NOT STARTED`, `IN PROGRESS`, `PARTIAL`, `PASS`, `BLOCKED`.
- Không chuyển Day nếu gate trước chưa `PASS`, trừ khi task sau độc lập và execution ledger ghi rõ deviation.
- Mỗi Day phải ghi: files changed, SRS sheets/items, Impact IDs, State IDs, tests, evidence, known issues và sign-off.
- Mỗi cụm chức năng phải đi đủ vòng `Build -> Feature Test -> Fix/Verify/Integration -> Gate`; không dồn testing về cuối phase.
- Ngày Feature Test và ngày Fix/Verify/Integration không được dùng để mở scope feature mới.

## Day 1-5: Baseline lịch sử

### Day 1 - Source lock và audit hiện trạng

- Trạng thái: `PARTIAL`.
- Đã có một số bằng chứng QA/infra cũ nhưng thiếu bộ source lock tháng 7.
- Còn thiếu: source hash, phân loại dirty worktree, route/schema/test inventory chuẩn.
- Xử lý tiếp: chuyển phần còn thiếu sang Day 6.

### Day 2 - Reuse audit Phase 1

- Trạng thái: `PASS WITH NOTES`.
- Evidence: `phase1_reuse_audit.md`, `phase1_test_impact.md`, `day2_blockers.md`.
- Không làm lại toàn bộ; chỉ cập nhật nếu Day 6 phát hiện file mới hoặc quyết định mới.

### Day 3 - Contract, navigation, state

- Trạng thái: `PARTIAL`.
- Có route/API/test docs và impact trace.
- Còn thiếu contract implementation-grade, state ownership, permission matrix và traceability hoàn chỉnh.
- Xử lý tiếp: Day 7-8.

### Day 4 - Design system và app shell

- Trạng thái: `PARTIAL`.
- Code/test đã lan sang nhiều feature nhưng primitive và token chưa khóa.
- Còn lệch `AppColors.primary500`, còn direct Material widgets, `/community` chưa được quyết định, visual proof chỉ capture.
- Xử lý tiếp: Day 9-10.

### Day 5 - Auth artifact và Phase 2 contract artifact

- Trạng thái: `PARTIAL` cho Auth; `ARTIFACT PASS ONLY` cho contract Phase 2.
- Auth còn thiếu OTP resend/expiry, secure storage adapter test và visual fidelity.
- Phase 2 chưa có Prisma models/routes/services.
- Xử lý tiếp: Auth ở Day 13-16; Phase 2 ở Day 34 trở đi.

## Stage A: Recovery, foundation và quality gate - 7 ngày

### Day 6 - Rebaseline, source lock và worktree classification

- Mục tiêu: biết chính xác cái gì đang tồn tại và được phép tích hợp.
- Input: hai SRS, Figma node/version, `git status`, Day 1-5 artifacts, test logs ngày 13-07-2026.
- Tasks:
  - Hash và ghi metadata nguồn.
  - Phân loại 257 worktree entries thành user source, implementation candidate, generated evidence, stale/experiment, chưa rõ.
  - Đối chiếu repo inventory: mobile, backend, Prisma, tests, config.
  - Cập nhật execution ledger Day 1-5.
- Files dự kiến: `docs/engineering/pawmate_source_lock_v1.md`, `docs/engineering/pawmate_dirty_worktree_audit_v1.md`, `docs/engineering/pawmate_repo_inventory_v1.md`.
- Verification: `git status --short`, route/schema/test inventory, file hash.
- DoD/Gate G0: 100% entry có owner/category; không xóa/revert file; blocker chưa rõ có action cụ thể.
- Dependency: không có.

### Day 7 - API/data contract lock

- Mục tiêu: loại bỏ việc dev phải đoán API và data model.
- Input: SRS Item Spec/Impact_Matrix, Day 3 docs, Prisma schema, current Fastify routes.
- Tasks:
  - Chốt public/auth read cho vets, rescue và adoption listing.
  - Chốt canonical IDs, đặc biệt `listingId`.
  - Định nghĩa request/response DTO, status codes, error envelope, validation, pagination/filter/sort.
  - Định nghĩa idempotency/duplicate semantics và media/storage contract.
  - Bỏ hướng in-memory production trước migration.
- Files dự kiến: `docs/architecture/pawmate_api_contract_v1.md`, cập nhật `phase2_route_data_contract.json` và contract tests.
- Verification: schema examples validate; route table không trùng/mâu thuẫn; API contract checker pass.
- DoD: mỗi endpoint có auth, input, output, errors, side effects và invalidation.
- Dependency: Day 6 G0.

### Day 8 - Navigation, state, permission và traceability lock

- Mục tiêu: khóa impact xuyên màn trước khi tiếp tục UI.
- Input: SRS Flow_Map, Impact_Matrix, State_Coverage, router/providers hiện tại.
- Tasks:
  - Chốt navigation map và quyết định `/community`.
  - Chốt state ownership, lifetime, invalidation, draft persistence.
  - Chốt permission matrix cho guest/user/owner/chat participant.
  - Tạo traceability cho 32 screens, 50 impact rows và state IDs.
- Files dự kiến: `docs/architecture/pawmate_state_navigation_permission_v1.md`, `docs/qa/pawmate_traceability_matrix_v1.csv`.
- Verification: mỗi Impact ID có source, target, trigger, data, permission, fallback và planned test.
- DoD/Gate G1: không còn route/permission/shared-state mơ hồ.
- Dependency: Day 7.

### Day 9 - Token, typography và primitive contract

- Mục tiêu: khóa nền visual trước khi sửa từng màn.
- Input: Figma v0.27, `day1_design_system.md`, theme/widgets hiện tại.
- Tasks:
  - So sánh token code với design; chốt color, type scale, spacing, radius, shadow.
  - Lập component contract cho button, input, card, chip, status, upload, CTA bar, nav.
  - Xác định screen nào đang tự vẽ component và migration order.
- Files dự kiến: `mobile/lib/app/theme/*`, component contract doc, token tests.
- Verification: token snapshot/unit tests; kiểm tra `#B54D1D`; không còn token trùng nghĩa không có lý do.
- DoD: một bảng token và một API component duy nhất cho Phase 1/2.
- Dependency: Day 8.

### Day 10 - Shared primitives, app shell và visual harness implementation

- Mục tiêu: có bộ UI dùng chung và phép đo visual thật.
- Tasks:
  - Hoàn thiện TopBar, BottomNav, PageScaffold, FixedCTA, Button, Input, Card, Chip, UploadTile, StateView, Skeleton, Toast.
  - Chuẩn hóa focus/disabled/loading/error semantics và touch target.
  - Thay screenshot capture-only bằng golden/reference diff cho pilot.
  - Cố định helper 390 và representative 360/412/430.
- Files dự kiến: `mobile/lib/core/widgets/*`, `mobile/test/test_support/*`, `mobile/test/visual/*`.
- Verification: widget tests, accessibility semantics, golden diff pilot app shell/form/state.
- DoD: feature mới không cần tự tạo button/nav/input; visual harness fail khi ảnh lệch có chủ ý.
- Dependency: Day 9.

### Day 11 - Foundation Feature Test

- Mục tiêu: kiểm thử độc lập token, primitives, app shell, route và visual harness trước khi dùng cho toàn app.
- Tasks: chạy unit/widget/semantics/golden ở 390; kiểm tra representative 360/412/430; keyboard/focus/disabled/loading/error; route/back/deep-link và bottom-nav active state.
- Output: foundation test report, visual diff evidence, defect list có severity/reproduction/owner.
- Verification: focused suites và nearest full mobile suite; lỗi cố ý về bounds/token phải làm test fail.
- DoD: 100% primitive trọng yếu có test; P0/P1 được ghi nhận, không triển khai feature mới trong ngày.
- Dependency: Day 10.

### Day 12 - Foundation Fix, Verify và Integration

- Mục tiêu: đóng defect nền tảng và chứng minh primitives/app shell dùng được xuyên module.
- Tasks: sửa P0/P1; thêm regression test; retest defect; tích hợp pilot Auth/Home/Form/State; cập nhật traceability/evidence.
- Output: resolved defect ledger, foundation integration report và known issues.
- Verification: focused retest -> full widget/provider suite -> golden pilot; analyze/build sanity.
- DoD/Gate G2: P0 = 0; P1 = 0 hoặc có approval; không còn lỗi nền tảng buộc các feature tự vẽ component riêng.
- Dependency: Day 11.

## Stage B: Phase 1 vertical slices - Build, Test, Fix và Gate - Day 13-30

### Day 13 - P1-01 Onboarding và P1-02 Login

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện hai entry screen theo SRS và Figma v0.27.
- Input: G2, SRS 01-02, Figma v0.27, code Auth hiện tại.
- Tasks: Refactor sang primitives; validation; loading/error; route; draft và session behavior.
- Files/modules: mobile/lib/features/auth, mobile/test/features/auth.
- Verification: Focused widget/provider tests, success/failure, golden 390.
- Output: Code, tests và visual evidence P1-01/P1-02.
- DoD: Focused tests pass; text/image/input/CTA/navigation không vỡ layout.
- Dependency: Day 12/G2.

### Day 14 - P1-03 Register và P1-04 OTP Verification

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện đăng ký và OTP với behavior thật.
- Input: Day 13, SRS 03-04, auth contract và state mapping.
- Tasks: Validation/submit; OTP timer/resend/invalid/expired; route và session transition.
- Files/modules: mobile/lib/features/auth, backend/src auth routes/services, auth tests.
- Verification: Unit/widget/API focused tests; golden 390; state ST-08/ST-09/ST-17/ST-18.
- Output: Code/tests/evidence P1-03/P1-04.
- DoD: Happy/negative paths pass; không fake timer/session; visual critical bounds đạt.
- Dependency: Day 13.

### Day 15 - Auth Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử độc lập toàn cụm P1-01..P1-04, không mở feature mới.
- Input: Build Day 13-14, auth testcase/traceability, backend test data.
- Tasks: Chạy functional, negative, session restore/logout/expiry, network/loading/error, route guard, visual và accessibility.
- Files/modules: mobile/test/features/auth, backend/tests, docs/qa/auth.
- Verification: Focused -> module -> API integration; onboarding/register/OTP/login journeys.
- Output: Auth test report, defect list, evidence theo build SHA.
- DoD: 100% testcase P0/P1 được chạy; defect có severity, repro, owner; P0/P1 chưa cần đóng trong ngày nhưng phải đầy đủ.
- Dependency: Day 14.

### Day 16 - Auth Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect Auth và chứng minh flow liên màn hình/session.
- Input: Defect list Day 15 và evidence thất bại.
- Tasks: Sửa P0/P1; thêm regression test; retest; chạy secure-storage/session integration và Auth-to-Home smoke.
- Files/modules: Auth implementation/tests, router/session store, docs/qa.
- Verification: Focused retest -> Auth full suite -> backend auth -> app restart/session restore.
- Output: Resolved defect ledger và Auth integration report.
- DoD: G3: P0=0; P1=0 hoặc approved; P1-01..04 có code/test/visual/evidence; không mở Pet trước khi gate đạt.
- Dependency: Day 15.

### Day 17 - Pet domain/API/provider contract

- Loại ngày: `BUILD`.
- Mục tiêu: Khóa dữ liệu dùng chung cho Pet List, Form, Home, Profile và Health.
- Input: G3, SRS 05-07/16, API contract, current DTO/repository/provider.
- Tasks: Audit DTO/mappers/repository/provider; avatar upload; CRUD; selected-pet invalidation; cache/error rules.
- Files/modules: backend/src pet, mobile/lib/features/pet, shared providers, tests.
- Verification: Repository/service/provider unit tests và media failure/draft proof.
- Output: Pet contract implementation và tests.
- DoD: Contract đủ cho mọi consumer; không hardcode production data ngoài fixture.
- Dependency: Day 16/G3.

### Day 18 - P1-05 Pet List và P1-06 Pet Form

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện list/form thật theo v0.27.
- Input: Day 17 contract, SRS 05-06, Figma frames/states.
- Tasks: Thumbnail; add/edit; fields/validation/media; fixed CTA; empty/loading/error; long form.
- Files/modules: mobile/lib/features/pet, mobile/test/features/pet.
- Verification: Add/edit/invalid/upload failure; widget tests; golden 390 và 360/412/430 form proof.
- Output: Code/tests/evidence P1-05/P1-06.
- DoD: Submit refresh list; không mất draft ngoài rule; CTA/nav không đè layout.
- Dependency: Day 17.

### Day 19 - P1-07 Home Screen và P1-16 Profile

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện Home/Profile và impact selected pet.
- Input: Day 18, SRS 07/16, Impact Matrix, Figma v0.27.
- Tasks: Pet carousel; reminder/vet/rescue/adoption entries; Xem thêm/Nhận nuôi; profile/account/settings routes; shared nav.
- Files/modules: mobile/lib/features/home, profile, shared shell, tests.
- Verification: Widget/provider tests; selected-pet switch; navigation; golden 390; overflow.
- Output: Code/tests/evidence P1-07/P1-16.
- DoD: Home/Profile hiển thị data thật; route đúng; shell không lệch giữa tab.
- Dependency: Day 18.

### Day 20 - Pet/Home/Profile Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử độc lập P1-05/P1-06/P1-07/P1-16 và impact liên màn.
- Input: Build Day 17-19, test data nhiều pet/empty/media error.
- Tasks: CRUD pet; selected-pet switch; Home/Profile refresh; navigation/back; empty/loading/offline; visual viewports.
- Files/modules: mobile/backend pet tests, home/profile widget tests, docs/qa/pet-home-profile.
- Verification: Focused -> module -> API integration; manual journey List->Form->Home->Profile.
- Output: Module test report, defect list, evidence.
- DoD: P0/P1 testcase chạy đủ; defect trace SRS/Impact/State; không code feature mới.
- Dependency: Day 19.

### Day 21 - Pet/Home/Profile Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Sửa lỗi và khóa shared pet state trước Vet/Health.
- Input: Defects Day 20 và current regression baseline.
- Tasks: Fix P0/P1; add regression; retest; integrate Auth->Home->Pet/Profile; verify cache/invalidation/media.
- Files/modules: Pet/Home/Profile implementation/tests, shared state/router.
- Verification: Focused retest -> module suites -> Auth/Pet/Home E2E smoke -> visual proof.
- Output: Resolved defects và integration report.
- DoD: G3A: P0=0; P1=0 hoặc approved; selected-pet/data/navigation ổn định.
- Dependency: Day 20.

### Day 22 - Vet contract, location và map foundation

- Loại ngày: `BUILD`.
- Mục tiêu: Khóa contract Vet trước UI.
- Input: G3A, SRS 08-11, location permission matrix, existing API/map code.
- Tasks: Search/filter/sort; geo/location fallback; clinic detail/review; map/list state; call/directions side effects.
- Files/modules: backend/src vet, mobile/lib/features/vet, location/map adapters, tests.
- Verification: API/provider/location permission tests; unavailable/offline fallback.
- Output: Vet contract/foundation code và tests.
- DoD: Map/list/detail/review consumers có contract rõ; permission denial không crash.
- Dependency: Day 21/G3A.

### Day 23 - P1-08 Vet Finder Map và P1-09 Vet List

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện map/list và state chuyển đổi.
- Input: Day 22, SRS 08-09, Figma/states.
- Tasks: Search; chips/filter; current location; markers/cards; list fallback; map unavailable; preserved filter/back state.
- Files/modules: mobile/lib/features/vet/presentation, providers, widget tests.
- Verification: Filter/order/map-list switch/permission/error; golden 390 và map bottom-sheet viewports.
- Output: Code/tests/evidence P1-08/P1-09.
- DoD: Map/list cùng nguồn state; fallback usable; không text/image overlay.
- Dependency: Day 22.

### Day 24 - P1-10 Vet Detail và P1-11 Write Review

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện detail/review và CTA ngoại hệ thống.
- Input: Day 23, SRS 10-11, vet/review contract.
- Tasks: Clinic media/info/services/rating; call/directions; review validation/submit; refresh detail/list.
- Files/modules: mobile/lib/features/vet, backend review routes/services, tests.
- Verification: Owner/auth/validation/API side effects; widget/golden 390; long text.
- Output: Code/tests/evidence P1-10/P1-11.
- DoD: Review persist và invalidate; CTA map/phone an toàn; fixed CTA không lệch.
- Dependency: Day 23.

### Day 25 - Vet Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử toàn hành trình Vet, không mở Health.
- Input: Build Day 22-24, clinic/review fixtures, permission profiles.
- Tasks: Home/Vet->Map/List->Detail->Call/Directions/Review; negative API/location/map; back-state; visual/a11y.
- Files/modules: Vet backend/mobile suites, docs/qa/vet.
- Verification: Focused -> API integration -> module -> manual journey; representative viewports.
- Output: Vet test report, defect list, evidence.
- DoD: P0/P1 coverage chạy đủ; defect có owner/repro/evidence.
- Dependency: Day 24.

### Day 26 - Vet Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect Vet và kiểm tra impact Home/Profile/notification.
- Input: Defects Day 25.
- Tasks: Fix P0/P1; regression tests; retest; integrate Home entry, location permission, review refresh, external intent fallback.
- Files/modules: Vet implementation/tests, router, location adapter.
- Verification: Focused retest -> Vet full suite -> cross-module smoke -> visual proof.
- Output: Resolved defect ledger và Vet integration report.
- DoD: G3B: P0=0; P1=0 hoặc approved; Vet E2E pass và state không stale.
- Dependency: Day 25.

### Day 27 - P1-12 Health Timeline và P1-13 Add Health Event

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện timeline và add event theo selected pet.
- Input: G3B, SRS 12-13, Pet state, health contract.
- Tasks: Timeline grouping; event types; form/date/time/clinic/notes; validation/save/error/loading/draft.
- Files/modules: mobile/lib/features/health, backend health routes/services, tests.
- Verification: Add event refresh timeline/Home reminder; unit/widget/API; 390 và long-form viewport.
- Output: Code/tests/evidence P1-12/P1-13.
- DoD: Event persist/invalidate đúng; draft không mất khi network fail.
- Dependency: Day 26/G3B.

### Day 28 - P1-14 Reminder Calendar và P1-15 Notification Center

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện reminder/notification và deep-link.
- Input: Day 27, SRS 14-15, event/notification contracts.
- Tasks: Calendar/list; snooze/done; read/read-all/dismiss; badge; target route; empty/loading/error/offline.
- Files/modules: mobile/lib/features/reminder, notification; backend services; tests.
- Verification: Status sync; deep-link; badge invalidation; widget/API/golden 390.
- Output: Code/tests/evidence P1-14/P1-15.
- DoD: Reminder/notification không stale; target route đúng và permission-safe.
- Dependency: Day 27.

### Day 29 - Health/Reminder/Notification Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử cụm Health với selected-pet và cross-screen impact.
- Input: Build Day 27-28, multi-pet/event/reminder/notification data.
- Tasks: Switch pet; add event->timeline/calendar/Home/notification; snooze/done/read; offline/error/deep-link; visual/a11y.
- Files/modules: Health/reminder/notification tests, docs/qa/health.
- Verification: Focused -> API integration -> module -> E2E journey.
- Output: Module test report, defects, evidence.
- DoD: P0/P1 testcase chạy đủ; defect trace Impact/State; không mở feature mới.
- Dependency: Day 28.

### Day 30 - Health Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect Health và hoàn tất bốn cụm Phase 1.
- Input: Defects Day 29.
- Tasks: Fix P0/P1; regression; retest; integrate Pet/Home/Profile/Vet/Health/Notification; verify shared badge/state.
- Files/modules: Implementation/tests của Health và shared providers/router.
- Verification: Focused retest -> module full suites -> cross-module smoke -> visual proof.
- Output: Resolved defects và Health integration report.
- DoD: G3C: P0=0; P1=0 hoặc approved; P1-12..15 và impacts pass.
- Dependency: Day 29.


## Stage C: Phase 1 acceptance - Day 31-33

### Day 31 - Phase 1 Visual, Responsive và Accessibility Test

- Loại ngày: `TEST`.
- Mục tiêu: QA toàn bộ 16 màn Phase 1 độc lập với logic tests.
- Input: G3C, Figma v0.27, 16 runtime screens, state set.
- Tasks: 390 reference diff; 360/412/430 representative; long text; keyboard/focus/semantics/touch/contrast/overflow/images.
- Files/modules: mobile/test/visual, docs/qa visual evidence.
- Verification: Pixel/critical bounds diff, accessibility checks và manual UI checklist.
- Output: Phase 1 visual/a11y report và defect list.
- DoD: P0 visual=0 hoặc defect đã ghi; mọi screen có evidence; không sửa chen trong test execution.
- Dependency: Day 30/G3C.

### Day 32 - Phase 1 Full Regression và Integration Test

- Loại ngày: `TEST/GATE PREP`.
- Mục tiêu: Chạy full automated/manual regression sau các module gates.
- Input: Day 31 findings, 16 screens, 22 impacts, all state mappings.
- Tasks: Flutter/backend full gates; Auth->Home->Pet->Vet->Health->Profile; offline/error; data persistence; navigation/back.
- Files/modules: All Phase 1/backend tests, docs/qa/phase1 regression.
- Verification: Exact commands/exit status; build SHA; testcase expected/actual; evidence index.
- Output: Phase 1 regression report và consolidated defect list.
- DoD: 100% P0/P1 regression scope executed; defect triaged trước sign-off.
- Dependency: Day 31.

### Day 33 - Phase 1 Fix, Full Retest và Sign-off

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng findings Phase 1 và khóa baseline trước Phase 2.
- Input: Defects Day 31-32.
- Tasks: Fix P0/P1; add regression tests; focused retest; rerun affected modules và full critical journeys; update traceability.
- Files/modules: Affected Phase 1/backend modules, tests và QA docs.
- Verification: Focused -> module -> full gates -> visual affected screens -> manual smoke.
- Output: Final Phase 1 report, known issues và sign-off.
- DoD: G4: P0=0; P1=0 hoặc approved; 16 screens/22 impacts có code-test-evidence.
- Dependency: Day 32.


## Stage D: Phase 2 Rescue - Build, Test, Fix và Gate - Day 34-49

### Day 34 - Rescue schema và migration foundation

- Loại ngày: `BUILD`.
- Mục tiêu: Tạo persistence thật cho Rescue.
- Input: G4/G1, Rescue SRS/contracts, Prisma schema.
- Tasks: Models/relations/indexes/migration/rollback/seed cho lost case/media/comment; repository interfaces.
- Files/modules: backend/prisma, backend/src/features/rescue, tests.
- Verification: Prisma validate; migration review; repository unit/integration tests.
- Output: Rescue persistence implementation và migration evidence.
- DoD: Không dùng in-memory production path; constraints khớp contract.
- Dependency: Day 33/G4.

### Day 35 - Rescue read API

- Loại ngày: `BUILD`.
- Mục tiêu: Cung cấp list/detail/map data ổn định.
- Input: Day 34 schema, P2-01/P2-04/P2-05 contracts.
- Tasks: List/filter/pagination/sort; detail; geo/radius; mapper/cache/error rules; auth/public decision.
- Files/modules: backend/src/features/rescue routes/services/repositories, tests.
- Verification: Route/service/repository tests; geo/filter/not-found/error.
- Output: Read API code/tests/evidence.
- DoD: API đủ wire list/detail/map, persistence được chứng minh.
- Dependency: Day 34.

### Day 36 - Rescue write/media/comment/status API

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện mutation và permission Rescue.
- Input: Day 35, P2-02/P2-03/P2-06/P2-07/P2-08 contracts.
- Tasks: Draft/publish; media/location; comment/discussion; owner-only status; idempotency; notification event; transaction.
- Files/modules: Rescue backend, media/storage adapter, tests.
- Verification: Positive/negative owner/viewer, media failure, rollback, duplicate tests.
- Output: Write API code/tests/evidence.
- DoD: Mutation contract đầy đủ; không permission leak/data loss.
- Dependency: Day 35.

### Day 37 - Rescue Backend Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử độc lập migration/API/permission trước UI.
- Input: Build Day 34-36, seeded DB, contract testcases.
- Tasks: Migration/rollback; CRUD; list/detail/geo; media/comment/status; owner/viewer; error/idempotency/concurrency.
- Files/modules: backend/tests/rescue, docs/qa/rescue-backend.
- Verification: Focused service -> repository DB -> route integration -> contract suite.
- Output: Backend test report, defects, DB evidence.
- DoD: P0/P1 backend scope chạy đủ; defect có repro/owner.
- Dependency: Day 36.

### Day 38 - Rescue Backend Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect backend và khóa contract cho UI.
- Input: Defects Day 37.
- Tasks: Fix P0/P1; add regression; retest; run migration from clean DB; API integration and event verification.
- Files/modules: Rescue backend/Prisma/tests/contracts.
- Verification: Focused retest -> DB integration -> route suite -> build/lint.
- Output: Resolved defects và API readiness report.
- DoD: G5A: P0=0; P1=0 hoặc approved; API/migration/permission stable.
- Dependency: Day 37.

### Day 39 - P2-01 Rescue Home

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện entry/list/map preview Rescue.
- Input: G5A, SRS P2-01, Figma/states.
- Tasks: 5 ca gần nhất; status; filter/refresh/pagination; map preview; empty/loading/error; bottom nav.
- Files/modules: mobile/lib/features/rescue, widget/provider tests.
- Verification: List order/filter/tap detail/map; API wiring; golden 390; long text.
- Output: Code/tests/evidence P2-01.
- DoD: Không visible Báo thấy; data thật; table/card focus và status alignment đạt.
- Dependency: Day 38/G5A.

### Day 40 - P2-02 Create Lost Alert và P2-03 Lost Info Form

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện two-step form với draft liên tục.
- Input: Day 39, SRS P2-02/03, write/media/map contract.
- Tasks: Upload; pet/lost info; map pin; hh:mm dd/mm/yyyy; privacy; validation; fixed CTA; retry/draft.
- Files/modules: Rescue mobile forms/providers/tests.
- Verification: Next/back/submit; invalid/media/map/network; widget/API; 390 và 360/412/430.
- Output: Code/tests/evidence P2-02/P2-03.
- DoD: Publish refresh list/map; draft không mất; CTA không che content.
- Dependency: Day 39.

### Day 41 - P2-04 Case Detail

- Loại ngày: `BUILD`.
- Mục tiêu: Hiển thị đầy đủ dữ liệu và quyền owner/viewer.
- Input: Day 40, SRS P2-04, read/write contract.
- Tasks: Media/status/time/pet/location/privacy/contact/comment entry/owner action/report-share theo SRS.
- Files/modules: Rescue detail/providers/tests.
- Verification: Owner/viewer; optional fields; status sync; fixed CTA; golden 390.
- Output: Code/tests/evidence P2-04.
- DoD: Không duplicate text/image; owner-only action không lộ cho viewer.
- Dependency: Day 40.

### Day 42 - Rescue Core Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử list->create->detail và draft/permission.
- Input: Build Day 39-41, owner/viewer accounts, media/location fixtures.
- Tasks: P2-01..04 functional/negative/state/offline/media/location/privacy/visual/navigation.
- Files/modules: Rescue mobile/backend suites, docs/qa/rescue-core.
- Verification: Focused -> API integration -> module -> owner/viewer E2E.
- Output: Core test report, defects, evidence.
- DoD: P0/P1 scope chạy đủ; defect trace SRS/Impact/State.
- Dependency: Day 41.

### Day 43 - Rescue Core Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect core trước map/comment/status.
- Input: Defects Day 42.
- Tasks: Fix P0/P1; regression; retest; list-create-detail-map preview sync; draft/process restart proof.
- Files/modules: Rescue core implementation/tests/router.
- Verification: Focused retest -> module suite -> backend/mobile integration -> visual affected screens.
- Output: Resolved defects và core integration report.
- DoD: G5B: P0=0; P1=0 hoặc approved; core Rescue stable.
- Dependency: Day 42.

### Day 44 - P2-05 Rescue Map

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện map/filter/bottom sheet và fallback.
- Input: G5B, SRS P2-05, geo API/location rules.
- Tasks: Markers/status filters/species/time; nearest list; bottom sheet; permission denied; map unavailable/list fallback.
- Files/modules: Rescue map/location providers/tests.
- Verification: Geo/filter/marker-card sync; permission/error; 390 và map sheet viewports.
- Output: Code/tests/evidence P2-05.
- DoD: Map và list cùng state; fallback usable; sheet không đè CTA/nav.
- Dependency: Day 43/G5B.

### Day 45 - P2-06 Case Comment

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện comment text/image/video và privacy warning.
- Input: Day 44, SRS P2-06, comment/media contract.
- Tasks: Composer; attachment; upload progress/retry; validation; optimistic/error behavior; no location button.
- Files/modules: Rescue comment/media providers/tests.
- Verification: Send/retry/order/media/privacy/offline draft; 390 + comment viewport.
- Output: Code/tests/evidence P2-06.
- DoD: Comment persist; draft an toàn; keyboard/composer không vỡ layout.
- Dependency: Day 44.

### Day 46 - P2-07 Case Status Update và P2-08 Case Discussion

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện owner transition và discussion thread.
- Input: Day 45, SRS P2-07/08, permission/event contract.
- Tasks: Chưa thấy->Đã thấy owner-only; confirmation/consequence; thread/reply/media; notification; list/map/detail sync.
- Files/modules: Rescue status/discussion providers/tests.
- Verification: Owner/viewer negative; concurrency/stale status; discussion order/reply; golden 390.
- Output: Code/tests/evidence P2-07/P2-08.
- DoD: Status sync xuyên màn; viewer không đổi status; fixed CTA/icon không clipped.
- Dependency: Day 45.

### Day 47 - Rescue Interaction Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử map/comment/status/discussion toàn diện.
- Input: Build Day 44-46, multi-user/owner/viewer data.
- Tasks: P2-05..08 functional/negative/permission/offline/media/location/concurrency/deep-link/visual.
- Files/modules: Rescue suites, docs/qa/rescue-interaction.
- Verification: Focused -> API integration -> multi-user E2E -> representative viewport.
- Output: Interaction test report, defects, evidence.
- DoD: P0/P1 scope chạy đủ; permission/data-loss defects được ưu tiên P0.
- Dependency: Day 46.

### Day 48 - Rescue Interaction Fix, Verify và Full Integration

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng defect interaction và chạy full Rescue E2E.
- Input: Defects Day 47.
- Tasks: Fix P0/P1; regression; retest; run create->detail->comment->status->map/list sync; notification/deep-link.
- Files/modules: All Rescue mobile/backend modules/tests.
- Verification: Focused retest -> module -> full Rescue E2E -> affected visual.
- Output: Resolved defects và Rescue integration report.
- DoD: P0=0; P1=0 hoặc approved; core + interaction không regression.
- Dependency: Day 47.

### Day 49 - Rescue Full Regression và Sign-off

- Loại ngày: `TEST/GATE`.
- Mục tiêu: Khóa Rescue trước Adoption.
- Input: Day 48 integrated build, P2-01..08, impacts/states.
- Tasks: Full backend/mobile/manual/visual regression; 390 + representative viewports; evidence completeness.
- Files/modules: All Rescue tests, docs/qa/rescue regression.
- Verification: Exact commands/exit; owner/viewer; offline/error; migration/data persistence.
- Output: Final Rescue report và known issues.
- DoD: G5: P0=0; P1=0 hoặc approved; P2-01..08 code-test-evidence đầy đủ.
- Dependency: Day 48.


## Stage E: Phase 2 Adoption - Build, Test, Fix và Gate - Day 50-58

### Day 50 - Adoption listing/request schema và API

- Loại ngày: `BUILD`.
- Mục tiêu: Tạo persistence/list/request flow Adoption.
- Input: G5, Adoption SRS/contracts, Prisma schema.
- Tasks: Listing/profile/filter/swipe outcome; request create/status/duplicate; permission/migration/index/seed.
- Files/modules: backend/prisma, backend/src/features/adoption, tests.
- Verification: Migration/repository/service/route tests; duplicate/owner/auth/error.
- Output: Adoption listing/request API và tests.
- DoD: Không in-memory; canonical listingId; request persistence đúng.
- Dependency: Day 49/G5.

### Day 51 - Shelter chat backend

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện thread/message/media/unread contract.
- Input: Day 50 request model, P2-12 contract.
- Tasks: Thread by request; participant-only; message/media/order/read/unread/idempotency; notification event.
- Files/modules: backend/src/features/chat, storage/notification adapters, tests.
- Verification: Participant negative; order/retry/media/transaction/unread tests.
- Output: Chat backend code/tests/evidence.
- DoD: Không participant leak; message persist/idempotent.
- Dependency: Day 50.

### Day 52 - Adoption Backend Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử listing/request/chat trước UI.
- Input: Build Day 50-51, adopter/shelter/nonparticipant fixtures.
- Tasks: Migration; listing/filter/profile; request duplicate/status; chat participant/media/order/unread; notification/errors.
- Files/modules: backend/tests/adoption-chat, docs/qa/adoption-backend.
- Verification: Repository DB -> service -> route/contract -> event integration.
- Output: Backend test report, defects, evidence.
- DoD: P0/P1 backend scope chạy đủ; defect có owner/repro.
- Dependency: Day 51.

### Day 53 - Adoption Backend Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect và khóa backend Adoption.
- Input: Defects Day 52.
- Tasks: Fix P0/P1; add regression; clean migration; retest listing->request->chat and events.
- Files/modules: Adoption/chat backend/Prisma/tests.
- Verification: Focused retest -> DB/route suite -> build/lint.
- Output: Resolved defects và API readiness report.
- DoD: G6A: P0=0; P1=0 hoặc approved; contracts stable cho UI.
- Dependency: Day 52.

### Day 54 - P2-09 Adoption Swipe Deck và P2-10 Adoption Profile

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện discovery/profile theo interaction Tinder-style.
- Input: G6A, SRS P2-09/10, Figma v0.27.
- Tasks: Swipe left/right; card state; filters/location; profile media/health/verification/status; save/share/request entry.
- Files/modules: mobile/lib/features/adoption, tests.
- Verification: Gesture/undo/exhausted/empty/loading; profile variants; API; golden 390.
- Output: Code/tests/evidence P2-09/P2-10.
- DoD: Swipe deterministic; right opens correct profile/request; visual khác Rescue.
- Dependency: Day 53/G6A.

### Day 55 - P2-11 Adoption Request Form và P2-12 Shelter Chat

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện request/chat UI và persistence.
- Input: Day 54, SRS P2-11/12, request/chat contracts.
- Tasks: Form fields/validation/consent/duplicate/submitted; chat list/composer/media/retry/unread/offline draft.
- Files/modules: Adoption/chat mobile providers/tests.
- Verification: Submit/duplicate/failure; participant/send/retry/order/media/keyboard; 390 + form/chat viewports.
- Output: Code/tests/evidence P2-11/P2-12.
- DoD: Request/chat persist; no duplicate; draft safe; CTA/composer không lệch.
- Dependency: Day 54.

### Day 56 - Adoption UI Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử full swipe->profile->request->chat.
- Input: Build Day 54-55, adopter/shelter/nonparticipant accounts.
- Tasks: Functional/negative/permission/state/offline/media/notification/deep-link/visual/a11y.
- Files/modules: Adoption/chat mobile/backend suites, docs/qa/adoption.
- Verification: Focused -> API integration -> multi-role E2E -> viewports.
- Output: Adoption UI test report, defects, evidence.
- DoD: P0/P1 scope chạy đủ; permission/data-loss defect ưu tiên P0.
- Dependency: Day 55.

### Day 57 - Adoption Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng defect và kiểm tra cross-impact Home/Profile/Notification.
- Input: Defects Day 56.
- Tasks: Fix P0/P1; regression; retest; integrate Home Nhận nuôi/Xem thêm, notification, request status, chat.
- Files/modules: Adoption/chat/shared router/notification tests.
- Verification: Focused retest -> module -> cross-module E2E -> affected visual.
- Output: Resolved defects và integration report.
- DoD: P0=0; P1=0 hoặc approved; no stale request/unread state.
- Dependency: Day 56.

### Day 58 - Adoption Full Regression và Sign-off

- Loại ngày: `TEST/GATE`.
- Mục tiêu: Khóa Adoption trước settings.
- Input: Day 57 integrated build, P2-09..12, impacts/states.
- Tasks: Full backend/mobile/manual/visual regression; roles; persistence; notification; evidence completeness.
- Files/modules: All Adoption/chat tests, docs/qa/adoption regression.
- Verification: Exact commands/exit; migration/API/UI/permission/visual proof.
- Output: Final Adoption report và known issues.
- DoD: G6: P0=0; P1=0 hoặc approved; P2-09..12 code-test-evidence đầy đủ.
- Dependency: Day 57.


## Stage F: Phase 2 Health/Preferences/Privacy và sign-off - Day 59-64

### Day 59 - Preferences/privacy backend và cross-impact

- Loại ngày: `BUILD`.
- Mục tiêu: Tạo persistence/rules cho notification/privacy/profile controls.
- Input: G6, SRS P2-13..16, privacy/notification contract.
- Tasks: Models/routes/providers save/load; defaults propagation to create/comment/chat; audit/owner permission; error handling.
- Files/modules: backend/prisma/features/preferences, mobile shared providers, tests.
- Verification: Repository/service/route tests; save failure; owner negative; propagation.
- Output: Preference/privacy backend code/tests.
- DoD: Settings tạo behavior thật, không chỉ toggle UI.
- Dependency: Day 58/G6.

### Day 60 - P2-13 Health Hub và P2-14 Notification Preferences

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện Health Hub và notification settings.
- Input: Day 59, SRS P2-13/14, Figma/states.
- Tasks: Content/tool entry; emergency Vet route; preference controls; checkbox semantics; save/load/success/failure.
- Files/modules: mobile/lib/features/health_hub, preferences, tests.
- Verification: Emergency deep-link; save/reopen/error; widget/golden 390.
- Output: Code/tests/evidence P2-13/P2-14.
- DoD: Cross-route/persistence pass; checkbox/toggle hiển thị đúng.
- Dependency: Day 59.

### Day 61 - P2-15 Privacy Defaults và P2-16 Profile Controls

- Loại ngày: `BUILD`.
- Mục tiêu: Hoàn thiện privacy/profile controls và propagation.
- Input: Day 60, SRS P2-15/16, rule provider.
- Tasks: Toggle/grouped settings/account entries; privacy metadata/copy; save failure/recovery; defaults consumers.
- Files/modules: mobile/lib/features/profile/preferences, Rescue/Chat consumers, tests.
- Verification: Toggle semantics; save/load; create/comment/chat reflect defaults; golden 390.
- Output: Code/tests/evidence P2-15/P2-16.
- DoD: Không mất toggle dot/checkmark; privacy áp dụng thật và owner-only.
- Dependency: Day 60.

### Day 62 - Health/Preferences/Privacy Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử P2-13..16 và impact xuyên module.
- Input: Build Day 59-61, owner accounts và preference combinations.
- Tasks: Functional/negative/permission/persistence/offline/state/visual; emergency Vet; privacy propagation; notification behavior.
- Files/modules: Preferences/privacy/health tests, docs/qa/settings.
- Verification: Focused -> API integration -> cross-module E2E -> visual/a11y.
- Output: Feature test report, defects, evidence.
- DoD: P0/P1 scope chạy đủ; privacy leak là P0.
- Dependency: Day 61.

### Day 63 - Health/Preferences/Privacy Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION/GATE`.
- Mục tiêu: Đóng defect support modules trước Phase 2 regression.
- Input: Defects Day 62.
- Tasks: Fix P0/P1; regression; retest; integrate Rescue/Adoption/Chat/Profile/Notification; verify restart persistence.
- Files/modules: Affected mobile/backend modules/tests.
- Verification: Focused retest -> module -> cross-impact journeys -> affected visual.
- Output: Resolved defects và integration report.
- DoD: G7A: P0=0; P1=0 hoặc approved; propagation ổn định.
- Dependency: Day 62.

### Day 64 - Phase 2 Full Regression, Fix Gate và Sign-off

- Loại ngày: `TEST/GATE`.
- Mục tiêu: Khóa 16 màn Phase 2 trước device QA.
- Input: G5/G6/G7A, 16 screens, 28 impacts, all states.
- Tasks: Full backend/mobile/manual/visual regression; rerun critical failed tests; permission review; evidence completeness.
- Files/modules: All Phase 2 tests, docs/qa/phase2 regression.
- Verification: Exact commands/exit; 390 + representative viewports; multi-role/offline/persistence.
- Output: Final Phase 2 report, defects/known issues và sign-off.
- DoD: G7: P0=0; P1=0 hoặc approved; mọi P2 screen có code-test-evidence.
- Dependency: Day 63.


## Stage G: Device QA, cross-phase, non-functional và release - Day 65-78

### Day 65 - Detailed Testcase Design và Test-data Freeze

- Loại ngày: `TEST PREP`.
- Mục tiêu: Khóa bộ testcase trước Android execution.
- Input: Hai SRS, 50 impacts, State Coverage, Flow Map, traceability, module reports.
- Tasks: Map automated/manual coverage; functional/negative/permission/offline/media/location/notification/a11y/lifecycle; seed profiles.
- Files/modules: docs/qa/pawmate_android_test_cases_v1.xlsx, test-data manifest.
- Verification: Mỗi testcase có ID/precondition/steps/expected/build/device/evidence/defect fields; no UNMAPPED P0/P1.
- Output: Detailed testcase workbook và frozen test data.
- DoD: 32 screens/50 impacts/states mapped; execution order và owner rõ.
- Dependency: Day 64/G7.

### Day 66 - Android Toolchain, APK Build/Install và Emulator Smoke

- Loại ngày: `TEST`.
- Mục tiêu: Chứng minh app build/cài/mở trên Android runtime.
- Input: Day 65 pack, Flutter/Android config, SDK/AVD/env.
- Tasks: Doctor/audit SDK/AVD; debug APK; adb install/upgrade; cold start; app shell/auth/API smoke; logcat.
- Files/modules: mobile/android, build config, docs/qa/android environment.
- Verification: Commands/exit status, APK path/hash, install/launch/logcat/screenshots.
- Output: Android environment manifest và smoke report.
- DoD: Build/install/launch/connectivity pass hoặc blocker có evidence và recovery command.
- Dependency: Day 65.

### Day 67 - Android Emulator Regression Phase 1

- Loại ngày: `TEST`.
- Mục tiêu: Chạy 16 màn/22 impacts Phase 1 trên Emulator.
- Input: Day 66 build, Phase 1 testcase/data.
- Tasks: Auth, Pet/Home/Profile, Vet, Health/Reminder/Notification; states/navigation/back/persistence.
- Files/modules: Runtime app, docs/qa/android Phase 1.
- Verification: Expected/actual/status/evidence theo build SHA/emulator profile.
- Output: P1 execution report và defect list.
- DoD: 100% P0/P1 testcase Phase 1 được chạy; không sửa chen trong execution.
- Dependency: Day 66.

### Day 68 - Android Phase 1 Fix và Retest

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng defect runtime Phase 1.
- Input: Defects Day 67.
- Tasks: Fix P0/P1; add automated regression where feasible; rebuild/reinstall; retest defect and critical Phase 1 journeys.
- Files/modules: Affected mobile/backend modules/tests, Android QA docs.
- Verification: Focused tests -> build/install -> defect retest -> Phase 1 smoke.
- Output: Resolved defects và updated report.
- DoD: P0=0; P1=0 hoặc approved; no new regression in Phase 1.
- Dependency: Day 67.

### Day 69 - Android Emulator Regression Phase 2

- Loại ngày: `TEST`.
- Mục tiêu: Chạy 16 màn/28 impacts Phase 2 trên Emulator.
- Input: Day 68 build, Phase 2 testcase/data.
- Tasks: Rescue/Adoption/Health Hub/Preferences/Privacy/Profile; roles, state, persistence, navigation.
- Files/modules: Runtime app, docs/qa/android Phase 2.
- Verification: Expected/actual/status/evidence theo build SHA/emulator profile.
- Output: P2 execution report và defect list.
- DoD: 100% P0/P1 testcase Phase 2 chạy; permission/data loss tracked.
- Dependency: Day 68.

### Day 70 - Android Phase 2 Fix và Retest

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng defect runtime Phase 2.
- Input: Defects Day 69.
- Tasks: Fix P0/P1; regression; rebuild/reinstall; retest defect; run Rescue/Adoption/settings critical journeys.
- Files/modules: Affected mobile/backend modules/tests, Android QA docs.
- Verification: Focused -> build/install -> defect retest -> Phase 2 smoke.
- Output: Resolved defects và updated report.
- DoD: P0=0; P1=0 hoặc approved; permission/data-loss defect=0.
- Dependency: Day 69.

### Day 71 - Android Edge và Lifecycle Feature Test

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử failure modes đặc thù thiết bị.
- Input: Stable build Day 70 và edge testcase pack.
- Tasks: Permission deny/revoke; offline/reconnect; background/resume; process death/restart; keyboard/inset; picker; location/map; deep-link/notification.
- Files/modules: Runtime adapters, integration tests, docs/qa/android-edge.
- Verification: Device/emulator evidence, logcat, draft/persistence comparison.
- Output: Android edge report và defects.
- DoD: Toàn bộ P0/P1 edge cases chạy; data-loss/crash/permission leak triaged P0.
- Dependency: Day 70.

### Day 72 - Android Edge Fix, Verify và Integration

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng defect lifecycle/permission/offline.
- Input: Defects Day 71.
- Tasks: Fix; regression; rebuild/reinstall; retest exact lifecycle; rerun affected Auth/Rescue/Adoption flows.
- Files/modules: Affected adapters/providers/modules/tests.
- Verification: Focused -> build/install -> scripted/manual edge retest -> smoke.
- Output: Resolved edge defects và updated report.
- DoD: P0=0; P1=0 hoặc approved; app phục hồi đúng sau lifecycle events.
- Dependency: Day 71.

### Day 73 - Cross-phase Integration Regression

- Loại ngày: `TEST`.
- Mục tiêu: Kiểm thử các journey và shared state xuyên hai phase.
- Input: Stable Android build Day 72, 50 Impact IDs.
- Tasks: Auth->Home->Pet->Vet->Health; Rescue full; Adoption full; privacy/preferences propagation; notification/deep-link; offline recovery.
- Files/modules: All app/backend integration tests, docs/qa/cross-phase.
- Verification: Automated suites + Emulator journeys + DB/state checks.
- Output: Cross-phase regression matrix và defects.
- DoD: 100% P0/P1 impacts chạy; no stale/shared-state conflict.
- Dependency: Day 72.

### Day 74 - Cross-phase Fix, Verify và Retest

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng lỗi tích hợp trước non-functional QA.
- Input: Defects Day 73.
- Tasks: Fix P0/P1; regression; rerun affected impacts and four critical journeys; update traceability.
- Files/modules: Affected modules/tests/QA docs.
- Verification: Focused -> integration -> Emulator critical journeys.
- Output: Resolved defects và final cross-phase report.
- DoD: P0=0; P1=0 hoặc approved; Impact Matrix không còn failed/unmapped critical row.
- Dependency: Day 73.

### Day 75 - Accessibility, Viewport, Performance và Security Test

- Loại ngày: `TEST`.
- Mục tiêu: Chạy non-functional gate trên build đã ổn định.
- Input: Day 74 build, a11y/viewport/perf/security checklists.
- Tasks: 360/390/412/430; semantics/focus/touch/contrast; cold start/list/image/map memory; auth/storage/privacy/log sanity.
- Files/modules: mobile visual/a11y/perf tests, backend security sanity, docs/qa.
- Verification: Metrics/screenshots/logs/checklists theo build/device.
- Output: Non-functional QA report và defects.
- DoD: P0/P1 non-functional cases chạy; threshold deviations có evidence.
- Dependency: Day 74.

### Day 76 - Non-functional Fix và Retest

- Loại ngày: `FIX/INTEGRATION`.
- Mục tiêu: Đóng defect accessibility/layout/performance/security.
- Input: Defects Day 75.
- Tasks: Fix P0/P1; add regression; rerun affected viewports/a11y/perf/security; full smoke.
- Files/modules: Affected theme/widgets/backend/config/tests.
- Verification: Focused proof -> affected non-functional suite -> smoke.
- Output: Resolved defects và updated non-functional report.
- DoD: P0=0; P1=0 hoặc approved; không làm giảm functional behavior.
- Dependency: Day 75.

### Day 77 - Final Stabilization và Full Automated Retest

- Loại ngày: `FIX/INTEGRATION/GATE PREP`.
- Mục tiêu: Đóng mọi finding còn lại và tạo release baseline.
- Input: Open findings Day 64-76, final code/test matrix.
- Tasks: Fix approved remaining blockers; run full Flutter/backend/migration/contract/widget/integration/golden suites; Android smoke.
- Files/modules: Entire repo tests/build, docs/qa/release evidence.
- Verification: Exact commands/exit, artifact hashes, test summary, known issues.
- Output: Release candidate evidence pack và final defect ledger.
- DoD: P0=0; P1=0 hoặc explicitly approved; all required gates reproducible.
- Dependency: Day 76.

### Day 78 - Android Release Build và Release Candidate Sign-off

- Loại ngày: `RELEASE/GATE`.
- Mục tiêu: Tạo artifact release và quyết định phát hành.
- Input: Day 77 baseline, signing/config/env, traceability/evidence.
- Tasks: Build APK/AAB release; install/smoke; verify version/config; archive artifacts/logs; final PO/QA/tech checklist.
- Files/modules: mobile/android, release config, docs/qa/release readiness.
- Verification: Release build/install/launch; hash; no debug-only claim; rollback/known issues.
- Output: Release APK/AAB, readiness report và sign-off.
- DoD: G8: release artifact pass; nếu thiếu signing ghi BLOCKED_RELEASE_SIGNING; không còn P0/P1 ngoài approval.
- Dependency: Day 77.


## Ma trận kiểm soát Input/Output/QA hằng ngày

| Day | Loại | Input chính | Output bắt buộc | Verification/exit | Dependency |
|---:|---|---|---|---|---|
| 6 | BUILD | SRS/Figma/repo/worktree | Source lock/audit/inventory | 100% worktree classified; hashes/inventory | - |
| 7 | BUILD | SRS/API/schema/routes | API/data contract | Contract checker; no ambiguous endpoint | Day 6/G0 |
| 8 | BUILD | Flow/Impact/State/router | State/navigation/permission/traceability | 50 impacts mapped | Day 7 |
| 9 | BUILD | Figma/design system/theme | Token/primitive contract | Token tests; no unexplained duplicate | Day 8/G1 |
| 10 | BUILD | Day 9 contract/current widgets | Primitives/app shell/visual harness | Widget/semantics/golden pilot | Day 9 |
| 11 | TEST | Day 9-10 outputs | Foundation test report/defects | Unit/widget/route/visual/viewports | Day 10 |
| 12 | FIX/GATE | Day 11 defects | Resolved defects/integration report | Focused->full->golden; G2 | Day 11 |
| 13 | BUILD | G2, SRS 01-02, Figma v0.27, code Auth hiện tại. | Code, tests và visual evidence P1-01/P1-02. | Focused widget/provider tests, success/failure, golden 390. | Day 12/G2 |
| 14 | BUILD | Day 13, SRS 03-04, auth contract và state mapping. | Code/tests/evidence P1-03/P1-04. | Unit/widget/API focused tests; golden 390; state ST-08/ST-09/ST-17/ST-18. | Day 13 |
| 15 | TEST | Build Day 13-14, auth testcase/traceability, backend test data. | Auth test report, defect list, evidence theo build SHA. | Focused -> module -> API integration; onboarding/register/OTP/login journeys. | Day 14 |
| 16 | FIX/INTEGRATION/GATE | Defect list Day 15 và evidence thất bại. | Resolved defect ledger và Auth integration report. | Focused retest -> Auth full suite -> backend auth -> app restart/session restore. | Day 15 |
| 17 | BUILD | G3, SRS 05-07/16, API contract, current DTO/repository/provider. | Pet contract implementation và tests. | Repository/service/provider unit tests và media failure/draft proof. | Day 16/G3 |
| 18 | BUILD | Day 17 contract, SRS 05-06, Figma frames/states. | Code/tests/evidence P1-05/P1-06. | Add/edit/invalid/upload failure; widget tests; golden 390 và 360/412/430 form proof. | Day 17 |
| 19 | BUILD | Day 18, SRS 07/16, Impact Matrix, Figma v0.27. | Code/tests/evidence P1-07/P1-16. | Widget/provider tests; selected-pet switch; navigation; golden 390; overflow. | Day 18 |
| 20 | TEST | Build Day 17-19, test data nhiều pet/empty/media error. | Module test report, defect list, evidence. | Focused -> module -> API integration; manual journey List->Form->Home->Profile. | Day 19 |
| 21 | FIX/INTEGRATION/GATE | Defects Day 20 và current regression baseline. | Resolved defects và integration report. | Focused retest -> module suites -> Auth/Pet/Home E2E smoke -> visual proof. | Day 20 |
| 22 | BUILD | G3A, SRS 08-11, location permission matrix, existing API/map code. | Vet contract/foundation code và tests. | API/provider/location permission tests; unavailable/offline fallback. | Day 21/G3A |
| 23 | BUILD | Day 22, SRS 08-09, Figma/states. | Code/tests/evidence P1-08/P1-09. | Filter/order/map-list switch/permission/error; golden 390 và map bottom-sheet viewports. | Day 22 |
| 24 | BUILD | Day 23, SRS 10-11, vet/review contract. | Code/tests/evidence P1-10/P1-11. | Owner/auth/validation/API side effects; widget/golden 390; long text. | Day 23 |
| 25 | TEST | Build Day 22-24, clinic/review fixtures, permission profiles. | Vet test report, defect list, evidence. | Focused -> API integration -> module -> manual journey; representative viewports. | Day 24 |
| 26 | FIX/INTEGRATION/GATE | Defects Day 25. | Resolved defect ledger và Vet integration report. | Focused retest -> Vet full suite -> cross-module smoke -> visual proof. | Day 25 |
| 27 | BUILD | G3B, SRS 12-13, Pet state, health contract. | Code/tests/evidence P1-12/P1-13. | Add event refresh timeline/Home reminder; unit/widget/API; 390 và long-form viewport. | Day 26/G3B |
| 28 | BUILD | Day 27, SRS 14-15, event/notification contracts. | Code/tests/evidence P1-14/P1-15. | Status sync; deep-link; badge invalidation; widget/API/golden 390. | Day 27 |
| 29 | TEST | Build Day 27-28, multi-pet/event/reminder/notification data. | Module test report, defects, evidence. | Focused -> API integration -> module -> E2E journey. | Day 28 |
| 30 | FIX/INTEGRATION/GATE | Defects Day 29. | Resolved defects và Health integration report. | Focused retest -> module full suites -> cross-module smoke -> visual proof. | Day 29 |
| 31 | TEST | G3C, Figma v0.27, 16 runtime screens, state set. | Phase 1 visual/a11y report và defect list. | Pixel/critical bounds diff, accessibility checks và manual UI checklist. | Day 30/G3C |
| 32 | TEST/GATE PREP | Day 31 findings, 16 screens, 22 impacts, all state mappings. | Phase 1 regression report và consolidated defect list. | Exact commands/exit status; build SHA; testcase expected/actual; evidence index. | Day 31 |
| 33 | FIX/INTEGRATION/GATE | Defects Day 31-32. | Final Phase 1 report, known issues và sign-off. | Focused -> module -> full gates -> visual affected screens -> manual smoke. | Day 32 |
| 34 | BUILD | G4/G1, Rescue SRS/contracts, Prisma schema. | Rescue persistence implementation và migration evidence. | Prisma validate; migration review; repository unit/integration tests. | Day 33/G4 |
| 35 | BUILD | Day 34 schema, P2-01/P2-04/P2-05 contracts. | Read API code/tests/evidence. | Route/service/repository tests; geo/filter/not-found/error. | Day 34 |
| 36 | BUILD | Day 35, P2-02/P2-03/P2-06/P2-07/P2-08 contracts. | Write API code/tests/evidence. | Positive/negative owner/viewer, media failure, rollback, duplicate tests. | Day 35 |
| 37 | TEST | Build Day 34-36, seeded DB, contract testcases. | Backend test report, defects, DB evidence. | Focused service -> repository DB -> route integration -> contract suite. | Day 36 |
| 38 | FIX/INTEGRATION/GATE | Defects Day 37. | Resolved defects và API readiness report. | Focused retest -> DB integration -> route suite -> build/lint. | Day 37 |
| 39 | BUILD | G5A, SRS P2-01, Figma/states. | Code/tests/evidence P2-01. | List order/filter/tap detail/map; API wiring; golden 390; long text. | Day 38/G5A |
| 40 | BUILD | Day 39, SRS P2-02/03, write/media/map contract. | Code/tests/evidence P2-02/P2-03. | Next/back/submit; invalid/media/map/network; widget/API; 390 và 360/412/430. | Day 39 |
| 41 | BUILD | Day 40, SRS P2-04, read/write contract. | Code/tests/evidence P2-04. | Owner/viewer; optional fields; status sync; fixed CTA; golden 390. | Day 40 |
| 42 | TEST | Build Day 39-41, owner/viewer accounts, media/location fixtures. | Core test report, defects, evidence. | Focused -> API integration -> module -> owner/viewer E2E. | Day 41 |
| 43 | FIX/INTEGRATION/GATE | Defects Day 42. | Resolved defects và core integration report. | Focused retest -> module suite -> backend/mobile integration -> visual affected screens. | Day 42 |
| 44 | BUILD | G5B, SRS P2-05, geo API/location rules. | Code/tests/evidence P2-05. | Geo/filter/marker-card sync; permission/error; 390 và map sheet viewports. | Day 43/G5B |
| 45 | BUILD | Day 44, SRS P2-06, comment/media contract. | Code/tests/evidence P2-06. | Send/retry/order/media/privacy/offline draft; 390 + comment viewport. | Day 44 |
| 46 | BUILD | Day 45, SRS P2-07/08, permission/event contract. | Code/tests/evidence P2-07/P2-08. | Owner/viewer negative; concurrency/stale status; discussion order/reply; golden 390. | Day 45 |
| 47 | TEST | Build Day 44-46, multi-user/owner/viewer data. | Interaction test report, defects, evidence. | Focused -> API integration -> multi-user E2E -> representative viewport. | Day 46 |
| 48 | FIX/INTEGRATION | Defects Day 47. | Resolved defects và Rescue integration report. | Focused retest -> module -> full Rescue E2E -> affected visual. | Day 47 |
| 49 | TEST/GATE | Day 48 integrated build, P2-01..08, impacts/states. | Final Rescue report và known issues. | Exact commands/exit; owner/viewer; offline/error; migration/data persistence. | Day 48 |
| 50 | BUILD | G5, Adoption SRS/contracts, Prisma schema. | Adoption listing/request API và tests. | Migration/repository/service/route tests; duplicate/owner/auth/error. | Day 49/G5 |
| 51 | BUILD | Day 50 request model, P2-12 contract. | Chat backend code/tests/evidence. | Participant negative; order/retry/media/transaction/unread tests. | Day 50 |
| 52 | TEST | Build Day 50-51, adopter/shelter/nonparticipant fixtures. | Backend test report, defects, evidence. | Repository DB -> service -> route/contract -> event integration. | Day 51 |
| 53 | FIX/INTEGRATION/GATE | Defects Day 52. | Resolved defects và API readiness report. | Focused retest -> DB/route suite -> build/lint. | Day 52 |
| 54 | BUILD | G6A, SRS P2-09/10, Figma v0.27. | Code/tests/evidence P2-09/P2-10. | Gesture/undo/exhausted/empty/loading; profile variants; API; golden 390. | Day 53/G6A |
| 55 | BUILD | Day 54, SRS P2-11/12, request/chat contracts. | Code/tests/evidence P2-11/P2-12. | Submit/duplicate/failure; participant/send/retry/order/media/keyboard; 390 + form/chat viewports. | Day 54 |
| 56 | TEST | Build Day 54-55, adopter/shelter/nonparticipant accounts. | Adoption UI test report, defects, evidence. | Focused -> API integration -> multi-role E2E -> viewports. | Day 55 |
| 57 | FIX/INTEGRATION | Defects Day 56. | Resolved defects và integration report. | Focused retest -> module -> cross-module E2E -> affected visual. | Day 56 |
| 58 | TEST/GATE | Day 57 integrated build, P2-09..12, impacts/states. | Final Adoption report và known issues. | Exact commands/exit; migration/API/UI/permission/visual proof. | Day 57 |
| 59 | BUILD | G6, SRS P2-13..16, privacy/notification contract. | Preference/privacy backend code/tests. | Repository/service/route tests; save failure; owner negative; propagation. | Day 58/G6 |
| 60 | BUILD | Day 59, SRS P2-13/14, Figma/states. | Code/tests/evidence P2-13/P2-14. | Emergency deep-link; save/reopen/error; widget/golden 390. | Day 59 |
| 61 | BUILD | Day 60, SRS P2-15/16, rule provider. | Code/tests/evidence P2-15/P2-16. | Toggle semantics; save/load; create/comment/chat reflect defaults; golden 390. | Day 60 |
| 62 | TEST | Build Day 59-61, owner accounts và preference combinations. | Feature test report, defects, evidence. | Focused -> API integration -> cross-module E2E -> visual/a11y. | Day 61 |
| 63 | FIX/INTEGRATION/GATE | Defects Day 62. | Resolved defects và integration report. | Focused retest -> module -> cross-impact journeys -> affected visual. | Day 62 |
| 64 | TEST/GATE | G5/G6/G7A, 16 screens, 28 impacts, all states. | Final Phase 2 report, defects/known issues và sign-off. | Exact commands/exit; 390 + representative viewports; multi-role/offline/persistence. | Day 63 |
| 65 | TEST PREP | Hai SRS, 50 impacts, State Coverage, Flow Map, traceability, module reports. | Detailed testcase workbook và frozen test data. | Mỗi testcase có ID/precondition/steps/expected/build/device/evidence/defect fields; no UNMAPPED P0/P1. | Day 64/G7 |
| 66 | TEST | Day 65 pack, Flutter/Android config, SDK/AVD/env. | Android environment manifest và smoke report. | Commands/exit status, APK path/hash, install/launch/logcat/screenshots. | Day 65 |
| 67 | TEST | Day 66 build, Phase 1 testcase/data. | P1 execution report và defect list. | Expected/actual/status/evidence theo build SHA/emulator profile. | Day 66 |
| 68 | FIX/INTEGRATION | Defects Day 67. | Resolved defects và updated report. | Focused tests -> build/install -> defect retest -> Phase 1 smoke. | Day 67 |
| 69 | TEST | Day 68 build, Phase 2 testcase/data. | P2 execution report và defect list. | Expected/actual/status/evidence theo build SHA/emulator profile. | Day 68 |
| 70 | FIX/INTEGRATION | Defects Day 69. | Resolved defects và updated report. | Focused -> build/install -> defect retest -> Phase 2 smoke. | Day 69 |
| 71 | TEST | Stable build Day 70 và edge testcase pack. | Android edge report và defects. | Device/emulator evidence, logcat, draft/persistence comparison. | Day 70 |
| 72 | FIX/INTEGRATION | Defects Day 71. | Resolved edge defects và updated report. | Focused -> build/install -> scripted/manual edge retest -> smoke. | Day 71 |
| 73 | TEST | Stable Android build Day 72, 50 Impact IDs. | Cross-phase regression matrix và defects. | Automated suites + Emulator journeys + DB/state checks. | Day 72 |
| 74 | FIX/INTEGRATION | Defects Day 73. | Resolved defects và final cross-phase report. | Focused -> integration -> Emulator critical journeys. | Day 73 |
| 75 | TEST | Day 74 build, a11y/viewport/perf/security checklists. | Non-functional QA report và defects. | Metrics/screenshots/logs/checklists theo build/device. | Day 74 |
| 76 | FIX/INTEGRATION | Defects Day 75. | Resolved defects và updated non-functional report. | Focused proof -> affected non-functional suite -> smoke. | Day 75 |
| 77 | FIX/INTEGRATION/GATE PREP | Open findings Day 64-76, final code/test matrix. | Release candidate evidence pack và final defect ledger. | Exact commands/exit, artifact hashes, test summary, known issues. | Day 76 |
| 78 | RELEASE/GATE | Day 77 baseline, signing/config/env, traceability/evidence. | Release APK/AAB, readiness report và sign-off. | Release build/install/launch; hash; no debug-only claim; rollback/known issues. | Day 77 |

## Báo cáo cuối mỗi Day

1. Scope planned và scope thực tế.
2. Files changed.
3. SRS sheets/items, Impact IDs, State IDs.
4. Tests, exact command và exit status.
5. Visual/device/evidence paths và build SHA.
6. Defects mở/đóng theo severity, reproduction và owner.
7. Blockers/risks và thử nghiệm đã làm.
8. DoD status: `PASS`, `PARTIAL`, `BLOCKED`.
9. Sign-off recommendation: chuyển Day, tiếp tục cùng Day hoặc kích hoạt contingency.
10. Ngày `TEST` và `FIX/INTEGRATION` phải xác nhận không mở scope feature mới.


