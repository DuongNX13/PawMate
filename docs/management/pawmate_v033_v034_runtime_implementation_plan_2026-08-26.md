# PawMate v0.33/v0.34 — Kế hoạch đồng bộ toàn bộ UI và phát triển chức năng mới

**Phiên bản:** 1.0  
**Ngày lập:** 26/08/2026  
**Phạm vi:** Flutter mobile, backend/API liên quan, kiểm thử Android/iOS và tài liệu traceability.  
**Không thuộc phạm vi của kế hoạch:** sửa hoặc ghi đè các page Figma lịch sử; thay đổi năm anchor đã duyệt; thay đổi business rule ngoài SRS mà chưa có Product/BA approval.

## 1. Kết luận điều hành

Không nên “làm lại từ đầu”. Code hiện tại đã có đủ 32 screen class tương ứng Phase 1/Phase 2, backend đã có các module Auth, Pet, Vet, Health, Reminder, Notification, Rescue, Adoption và Preferences. Việc đúng cần làm là:

1. Đóng băng và hợp thức hóa baseline đang rất dirty.
2. Hòa giải các khác biệt giữa SRS v1.2, Figma v0.33/v0.34 và runtime hiện tại.
3. Refactor foundation để 32 màn dùng cùng một design system, shell và responsive contract.
4. Hoàn thiện những interaction mới còn thiếu hoặc mới là placeholder.
5. Phủ đủ contextual state, flag-off, accessibility và cross-platform.
6. Chỉ mở rollout sau khi có bằng chứng Android và iOS độc lập.

## 2. Nguồn sự thật và thứ tự ưu tiên

1. **SRS v1.2 ngày 25/08/2026:** nghiệp vụ, quyền, copy, state và recovery behavior.
2. **Router/API/code live:** route và behavior thực sự đang tồn tại.
3. **Figma v0.33 QA PASS:** visual/composition cho 32 canonical, 10 detail/interaction, 28 contextual state và 8 flag-off variant.
4. **Figma v0.34:** responsive/cross-platform contract gồm 63 Full Responsive, 42 Proportional Scaling và 8 stress proof.
5. **Năm anchor:** Home, Vet, Health, Rescue, Profile là UI/UX source of truth.
6. **Code-owned assets:** `PawMateBottomNav` và icon trong `assets/icons/navigation/` là source of truth runtime. Không generate lại icon Rescue hoặc cụm navigation.

Khi ba nguồn mâu thuẫn, không tự chọn ngầm. Ghi một row vào `CONTRACT_RECONCILIATION_MATRIX`, chỉ code sau khi owner tương ứng duyệt.

## 3. Baseline đã xác minh ngày 26/08/2026

### 3.1 Design và SRS

- Figma live có đủ các section v0.33 canonical/state/flag-off và v0.34 responsive/stress.
- SRS Phase 1 và Phase 2 đều là v1.2, 25 sheet/workbook.
- Artifact design đã khai báo 32 canonical, 10 detail, 28 state, 8 flag-off và 113 responsive frames.
- Các bằng chứng trên là **design/document proof**, chưa thay thế runtime proof.

### 3.2 Runtime/code

- Mobile có 32 file `*screen.dart`.
- Static scan hiện thấy 15/32 screen dùng `PawMatePageScaffold`, 17/32 còn dùng raw `Scaffold`.
- Chỉ 8 screen nhận diện rõ Full Responsive wrapper và 1 screen nhận diện rõ Proportional wrapper. Đây là khoảng trống lớn so với contract v0.34 gồm 21 + 21 family.
- Bottom navigation đã là component dùng chung, đúng năm tab và dùng repo asset.
- Rescue dùng compile-time flags, mặc định `rescueBrowse=false`, `rescueCreate=false`.
- Adoption đã có route/API/runtime code nhưng SRS Flow Map vẫn ghi một số route `DESIGN_ONLY_PHASE2`; phải hòa giải trước rollout.

### 3.3 Baseline và toolchain

- Nhánh hiện tại: `feature/day40-rescue-create-20260723`.
- HEAD hiện tại: `b882788d575afb46a021285b211d1cc4b7f2a3a8`.
- Worktree: 274 tracked modified + 681 untracked; không được reset/clean tự động.
- Backend test live: 41 suite pass, 348 test pass, 10 skip có cấu hình.
- Flutter analyze hiện **BLOCKED bởi environment**, không được coi là code regression: `.dart_tool/package_config.json` vẫn trỏ Flutter SDK cũ `P:/tools/flutter`, trong khi runtime hiện dùng `D:/My Playground/tools/flutter`.
- Toolchain đang chạy: Flutter 3.41.6 stable, Dart 3.11.4, Node 24.14.0, npm 11.9.0, JDK 17.0.19.

## 4. Gap matrix — phần nào rework, phần nào phát triển mới

| Nhóm | Hiện trạng runtime | Công việc |
|---|---|---|
| 5 anchor + bottom nav | Đã có, là source runtime | Giữ geometry/icon; chỉ sửa parity có bằng chứng |
| 32 canonical screens | Đủ class, foundation chưa đồng nhất | Rework UI, token, responsive, state và platform adaptation |
| Pet Detail/Edit | Route và UI đã có | Revalidate, align v0.33/v0.34, giữ draft/error/not-found |
| Reminder Editor | Có create sheet; chưa có edit contract hoàn chỉnh/API update | Phát triển edit + update API + optimistic/error behavior |
| Vet Review List | Có review list/report/write sheet | Rework visual, empty/pagination/permission |
| My Adoption Requests | Đã có screen/API | Rework visual và state; kiểm tra long status/empty/error |
| Rescue expanded 5 ca | Home hiện render list/load-more; chưa có collapse/expand đúng DT-04 | Phát triển interaction mới |
| Rescue selected map case | Map hiện reorder list khi chọn marker; chưa có contextual card + close + CTA đúng DT-05 | Phát triển interaction mới |
| Report Review Sheet | Chưa có surface đúng DT-08 | Phát triển mới trước publish |
| Rescue Location Picker | Có sheet nhưng map là placeholder và tọa độ hard-code | Thay bằng picker thật, permission/manual fallback và privacy blur |
| Adoption Filter | Có species + distance, áp dụng tức thì; thiếu age và Apply contract | Hoàn thiện filter model/sheet/API query/no-result |
| Shelter Chat | Có quick reply, composer, draft/media | Rework UI; verify IME, privacy, retry và thread ownership |
| Contextual states | Có shared state view nhưng chưa chứng minh đủ 28 state trên owner screen | Implement + test theo state-application matrix |
| Runtime flag-off | Rescue có compile-time flag; Adoption contract mâu thuẫn | Reconcile và fail-closed test trước rollout |
| Cross-platform | Figma có Android/iOS intent; runtime proof chủ yếu Android | Implement adaptive primitives + hosted iOS proof |

## 5. Kiến trúc đích

### 5.1 Foundation dùng chung

- `AppColors`, `PawMateStatusColors`, typography, spacing, radius, shadow, motion là token duy nhất.
- `PawMatePageScaffold` sở hữu safe area, brand canvas, fixed CTA và bottom navigation.
- `PawMateResponsiveFrame` cho Group A; `PawMateScaledFrame` cho Group B.
- Shared primitive bắt buộc: top bar, bottom nav, button, icon button, card, chip, text field, state view, modal/sheet, fixed CTA, pet avatar/media, map overlay, skeleton, inline feedback.
- Không đặt màu/font/radius tùy ý trong feature screen trừ semantic exception có test.
- Decoration chỉ là non-semantic layer, không được làm che text, ảnh thú cưng, CTA hoặc touch target.

### 5.2 Navigation contract

- Năm branch giữ state bằng `StatefulShellRoute.indexedStack`.
- Bottom nav luôn sát physical bottom safe area, không nằm trong scroll body.
- Reselect tab: quay về branch root; deep link và returnTo phải khôi phục đúng branch.
- Detail/overlay không tự thêm bottom nav nếu Figma/SRS không có.
- Icon Rescue luôn dùng `assets/icons/navigation/rescue.png`.

### 5.3 Responsive contract

**Full Responsive — 21 family, kiểm thử 360×800, 390×844, 430×932:**

- P1-05, P1-07, P1-08, P1-09, P1-10, P1-12, P1-14, P1-15, P1-16.
- P2-01, P2-04, P2-05, P2-08, P2-09, P2-10, P2-12, P2-13.
- DT-01 Pet Detail, DT-03 My Adoption Requests, DT-04 Rescue Expanded, DT-05 Rescue Selected.

**Proportional Scaling — 21 family, kiểm thử 360×800 và 430×932:**

- P1-01, P1-02, P1-03, P1-04, P1-06, P1-11, P1-13.
- P2-02, P2-03, P2-06, P2-07, P2-11, P2-14, P2-15, P2-16.
- Pet Edit, Reminder Editor, Report Review, Rescue Location Picker, Adoption Filter, Vet Review List.

Không dùng `Transform.scale` mù. Group B giữ composition nhưng vẫn phải scroll/IME-safe và không clipping.

## 6. Roadmap thực thi

## W0 — Freeze baseline và hòa giải contract

**Mục tiêu:** tạo điểm bắt đầu có thể phục hồi và khóa denominator thực tế.

**Definition of Ready**

- Có quyền tạo snapshot/branch/checkpoint nhưng không xóa thay đổi người dùng.
- SRS v1.2 và Figma live truy cập được.

**Thực hiện**

1. Ghi manifest toàn bộ 955 dirty entries, hash file production và hash SRS/Figma evidence.
2. Tách inventory thành production source, test, generated, evidence, docs và local-only.
3. Khôi phục Flutter package resolution bằng SDK hiện tại; ghi hash `pubspec.lock` trước/sau.
4. Dựng bốn matrix mới:
   - `SCREEN_RUNTIME_PARITY_MATRIX` — 32 canonical + 10 detail.
   - `CTA_ROUTE_HANDLER_MATRIX` — mọi enabled/disabled CTA.
   - `STATE_APPLICATION_MATRIX` — 28 state × owning screen.
   - `RESPONSIVE_PLATFORM_MATRIX` — 21 FR + 21 PS + 8 stress.
5. Hòa giải các điểm mâu thuẫn:
   - Adoption `DESIGN_ONLY` trong SRS nhưng route/API đã live.
   - SRS roadmap rows Day 37/38 đã stale so với ledger tới Day 78.
   - Rescue flag source, rollout owner và production default.

**Allowlist:** docs/management, docs/product addendum, scripts/qa, dependency metadata cần thiết.  
**Denylist:** không sửa feature code; không reset/clean; không sửa Figma lịch sử.

**PASS**

- Baseline manifest đủ 100%, có rollback hash.
- `flutter analyze` chạy được từ SDK đã khóa.
- Mọi family/CTA/state có đúng một owner và trạng thái `EXISTS`, `PARTIAL`, `MISSING` hoặc `OUT_OF_SCOPE`.
- Product/BA chốt adoption/rescue flag contract.

**Rollback:** trả dependency metadata về hash trước W0; source code chưa đổi.  
**Approver:** Product Owner + Tech Lead + BA.

## W1 — Design-system foundation và regression harness

**Mục tiêu:** chuẩn hóa shared component trước khi sửa màn hàng loạt.

**Thực hiện**

1. Khóa token theo năm anchor; loại one-off color/radius/font nổi bật.
2. Hoàn thiện `PawMatePageScaffold`, responsive/scaled frames và safe-area policy.
3. Khóa `PawMateBottomNav` bằng contract test: đúng 5 tab, asset, active color, geometry, physical bottom.
4. Chuẩn hóa adaptive dialog/sheet/action sheet/back/date/time picker cho Android/iOS.
5. Tạo deterministic golden harness: font, locale `vi_VN`, timezone, clock, seed, fake network/location/map, disable animation.
6. Tạo component catalog/goldens cho mọi primitive ở text scale 1.0/1.3/2.0.

**Allowlist:** `mobile/lib/app/theme/**`, `mobile/lib/core/widgets/**`, assets non-semantic được duyệt, foundation tests.  
**Denylist:** business service/API/schema/router behavior.

**PASS**

- Foundation widget/golden tests pass.
- Contrast, focus, 48dp target và CTA 52–56dp đạt contract.
- Bottom-nav reference diff = 0 ngoài antialias tolerance đã khóa.
- Không có generated icon/navigation asset.

**Rollback:** checkpoint W0 + foundation-only commit.  
**Approver:** Design Lead + Mobile Lead.

## W2 — Năm anchor và app shell

**Mục tiêu:** runtime anchor trở thành master thực sự trước propagation.

**Phạm vi:** Home, Vet, Health, Rescue, Profile và shell/router liên quan.

**Thực hiện**

- So từng anchor runtime ở original size với Figma 390×844.
- Cố định header/content/nav geometry, image crop/focal point, card density và CTA.
- Vet giữ map là visual stage lớn; clinic card compact, ảnh + tên + Google rating + giờ + địa chỉ + gọi/chỉ đường.
- Rescue giữ map hữu ích, không để list/card che marker hoặc nav.
- Revalidate branch preservation, reselect và deep link.

**PASS**

- 5/5 anchor parity được Design Lead duyệt ở original size.
- 5/5 bottom nav cùng geometry và đúng icon Rescue.
- Không overflow/wrap bất thường ở 360/390/430 và text scale 2.0.
- Router/navigation tests pass.

**Rollback:** foundation checkpoint; mỗi anchor là một commit độc lập.  
**Approver:** Product Owner + Design Lead.

## W3 — Phase 1 canonical và detail

**Mục tiêu:** đồng bộ 16 màn Phase 1 và 4 detail theo anchor.

**Tranches**

1. Auth/Onboarding: P1-01..P1-04.
2. Pet: P1-05..P1-07 + DT-01/DT-02.
3. Vet: P1-08..P1-11 + DT-07.
4. Health/Reminder/Notification/Profile: P1-12..P1-16 + DT-06.

**Chức năng cần bổ sung**

- Reminder Edit: prefill, update API, delete confirm, draft preservation, conflict/error recovery.
- Review list: empty state chỉ có `Viết đánh giá`; load-more chỉ xuất hiện khi còn cursor.
- Pet detail/edit: not-found/deleted, owner scope, image upload retry.

**PASS**

- 16/16 canonical + 4/4 detail parity pass.
- Phase 1 CTA/route/handler matrix 100%.
- ST-01..ST-24 và UX-25..UX-28 có trigger test ở mọi owner Phase 1.
- Unit/widget/API/golden/Android journeys pass.

**Rollback:** theo tranche; không gộp Auth, Pet, Vet và Health vào một commit.  
**Approver:** BA + Mobile Lead + QA Lead.

## W4 — Rescue interaction và privacy completion

**Mục tiêu:** hoàn thiện phần chức năng mới quan trọng nhất của SRS v1.2.

**Thực hiện**

1. DT-04: collapsed/expanded list tối đa 5 ca, giữ map hữu ích và nav cố định.
2. DT-05: tap marker hiển thị contextual card cơ bản, close và `Xem chi tiết` → P2-04; back giữ filter/map context.
3. DT-08: Report Review Sheet trước publish, gồm dấu hiệu, biệt danh, tính khí và privacy toggles.
4. DT-09: thay hard-coded location picker bằng map/location thật; permission denied → manual choice; public payload chỉ có vị trí làm mờ.
5. Đồng bộ publish → Home/list/map/detail; owner status → toàn app.
6. Backend enforce owner, không chỉ ẩn CTA client.

**Feature flag contract**

- Default vẫn false/false cho đến exit gate.
- Test riêng browse-only, browse+create và false/false.
- False/off: không gọi API, không fake data, deep link về Feature Unavailable/safe Rescue entry.

**PASS**

- 8/8 Rescue flag-off variants pass.
- DT-04/DT-05 stress 320×568, text 2.0 pass.
- Không lộ số nhà/tọa độ chính xác/contact riêng tư.
- Rescue API + DB clean migration + Android E2E pass.
- Hosted iOS render/interaction pass trước production enable.

**Rollback:** tắt flags; revert từng interaction commit; schema migration có down/forward-fix plan.  
**Approver:** Product Owner + Security/Privacy + Backend Lead.

## W5 — Adoption, Chat, Health Hub và Preferences

**Mục tiêu:** chuyển các flow hiện có từ implementation candidate sang SRS-aligned product behavior.

**Thực hiện**

1. Reconcile adoption route status; nếu chưa production-approved, thêm fail-closed availability contract thay vì để route live không kiểm soát.
2. DT-10 filter: species + age + distance, draft selection, `Áp dụng bộ lọc`, `Xóa bộ lọc`, no-result không còn item action cũ.
3. My Adoption Requests: status lifecycle, empty/error/expired/deleted.
4. Adoption request: chống duplicate pending request; submit success → My Requests/Chat.
5. Shelter Chat: ba quick replies, composer, media review, draft retry, IME-safe, participant authorization.
6. Health Hub → Vet emergency filter contract.
7. Notification Preferences/Privacy Defaults/Profile Controls: persisted state, OS-permission fallback và cross-feature privacy defaults.

**PASS**

- P2-09..P2-16 + DT-03/DT-10 parity pass.
- Adoption request/chat backend authorization tests pass.
- Chat stress proof 360×800/text 2.0/IME pass.
- Preference changes propagate đến Rescue/Chat/Notification behavior.

**Rollback:** feature availability/kill switch theo contract W0; module commits độc lập.  
**Approver:** Product Owner + BA + Security/Privacy.

## W6 — Contextual states và failure recovery

**Mục tiêu:** biến 28 design state thành behavior có trigger thật.

**Thực hiện**

- Implement ST-01..ST-24, UX-25..UX-28 tại owning screen, không chỉ tạo template.
- Mọi retry phải giữ filter, scroll, form draft hoặc chat draft theo SRS.
- Loading skeleton không layout shift; offline có cached-data policy rõ.
- No-result/empty không giữ CTA của item cũ.
- Session expired giữ returnTo allowlisted.
- Map unavailable có list fallback.

**PASS**

- State-application matrix đạt 100%; mỗi row có test ID và screenshot/device evidence.
- Không state nào chỉ biểu đạt bằng màu.
- Zero dead enabled CTA; zero recovery loop.

**Rollback:** state implementation theo module, shared state component giữ backward compatibility.  
**Approver:** QA Lead + Accessibility reviewer.

## W7 — Responsive và cross-platform

**Mục tiêu:** đạt runtime parity với v0.34, không chỉ golden parity.

**Thực hiện**

- Migrate đủ 21 Full Responsive và 21 Proportional Scaling family.
- Chạy đủ 8 stress scenario.
- Android: system back, TalkBack, permission dialog, edge-to-edge/insets.
- iOS: swipe-back, VoiceOver, safe area/home indicator, action sheet, date/time picker, keyboard.
- Dynamic content: long Vietnamese copy, list dài/rỗng, media missing, keyboard, notch và aspect ratio.

**PASS**

- 105 standard runtime/golden cases + 8 stress = 113/113 pass.
- Không overflow, clipping, collision, CTA obstruction, hidden pet focal point hoặc bottom-nav drift.
- TalkBack journeys và VoiceOver journeys cho các critical flow pass.
- Android/iOS screenshot diff có reviewer sign-off.

**Rollback:** responsive migration theo family; không rebaseline golden khi chưa có visual approval.  
**Approver:** Design Lead + Android reviewer + iOS reviewer.

## W8 — Integration, performance, security và data integrity

**Mục tiêu:** chứng minh UI rework không phá nghiệp vụ.

**Critical E2E journeys**

1. Onboarding → Register → OTP → Login/Home.
2. Pet list → Detail → Edit → persisted result.
3. Vet map/list → clinic detail → review list/write review.
4. Health event → Reminder create/edit → Notification.
5. Rescue Home collapse/expand → marker select → detail.
6. Lost alert → real location → review → publish → list/map/detail.
7. Adoption filter → profile → request → My Requests → Chat.
8. Profile Controls → Privacy/Notification → cross-feature propagation.

**Non-functional gates**

- Startup/frame/memory không regress quá budget đã khóa ở W0.
- Không preload đồng thời mọi branch nặng.
- Image decode theo display size; map/network fallback deterministic.
- Backend owner enforcement, privacy blur, media metadata stripping và secret scan.
- Clean DB migration + rollback/forward-fix proof.

**PASS**

- 8/8 E2E journeys pass trên Android; critical subset pass trên iOS.
- Full Flutter/backend suites, lint/analyze/build/coverage pass.
- 0 open P0/P1; P2 có owner và release decision rõ.

**Rollback:** flags off, backend rollback/forward fix, release artifact quay về RC trước.  
**Approver:** Tech Lead + QA Lead + Security/Privacy.

## W9 — Release candidate và rollout

**Thực hiện**

1. Build Android APK/AAB release và iOS simulator/archive proof theo lane được phép.
2. Staging verification với test account/data only.
3. Tạo traceability manifest: requirement → screen/state → test → artifact → hash.
4. Pilot rollout theo feature availability đã duyệt.
5. Theo dõi crash/ANR, failed deep link, permission funnel, map failure, chat/send error và adoption/rescue write failure.

**PASS**

- Release manifest bất biến và hash-verified.
- Product/BA/Design/QA/Engineering joint sign-off.
- Kill-switch/rollback đã thử trên staging.
- Không token, email thật, địa chỉ thật hoặc vị trí nhạy cảm trong artifact.

## 7. Command contract

| Gate | Working directory | Command chuẩn | PASS artifact |
|---|---|---|---|
| Resolve Flutter SDK | `mobile` | `flutter pub get` | package config dùng SDK hiện tại; lock hash recorded |
| Flutter analyze | `mobile` | `flutter analyze` | exit 0, raw log |
| Flutter unit/widget | `mobile` | `flutter test` | exit 0, test log |
| Coverage | `mobile` | `flutter test --coverage` | exit 0, `coverage/lcov.info` |
| Golden | `mobile` | `flutter test test/visual` | exit 0, diff folder empty/approved |
| Android integration | `mobile` | `flutter test integration_test/<journey>.dart -d <DEVICE_ID>` | device log + screenshot + hierarchy |
| Android release | `mobile` | `flutter build apk --release` và `flutter build appbundle --release` | APK/AAB + SHA-256 |
| Rescue enabled test | `mobile` | thêm `--dart-define=PAWMATE_RESCUE_BROWSE_ENABLED=true --dart-define=PAWMATE_RESCUE_CREATE_ENABLED=true` | enabled-flow evidence |
| Backend lint | `backend` | `npm run lint` | exit 0 |
| Backend test | `backend` | `npm test` | exit 0, suite/test counts |
| Backend coverage | `backend` | `npm run test:coverage` | exit 0, coverage report |
| Backend build | `backend` | `npm run build` | exit 0, `dist` |
| Prisma | `backend` | `npm run prisma:validate` | exit 0 |
| iOS simulator | hosted macOS | `flutter build ios --simulator --no-codesign` | build log + rendered screenshots |

Flaky retry: tối đa 1 retry sau khi đã giữ first-failure artifact. Retry không được xóa hoặc che lần fail đầu. Cùng một failure lặp lại sau correction thì dừng wave.

## 8. Traceability và evidence contract

Mỗi requirement/runtime case phải có:

`requirement_id`, `screen_id`, `detail_id`, `state_id`, `route`, `flag_mode`, `platform`, `viewport`, `text_scale`, `test_id`, `golden_id`, `device_evidence`, `expected`, `actual`, `status`, `commit_sha`, `artifact_path`, `sha256`, `reviewer`.

Evidence lưu repo-relative/build-relative dưới:

`output-evidence/ui-v033-v034-runtime/<wave>/<platform>/<artifact>`

Sau đó upload thành CI artifact. Chỉ dùng test account và dữ liệu tổng hợp.

## 9. Ước lượng và thứ tự nguồn lực

Đây là effort estimate cho một lane Mobile + một lane Backend/QA hỗ trợ, không phải cam kết lịch:

| Wave | Effort dự kiến | Có thể song song |
|---|---:|---|
| W0 | 2–3 ngày | Không; là gate bắt buộc |
| W1 | 3–4 ngày | Golden harness và token audit |
| W2 | 3–4 ngày | Năm anchor chia theo screen sau foundation |
| W3 | 6–8 ngày | 4 tranche Phase 1 có thể chia lane |
| W4 | 6–8 ngày | Backend privacy/location song song Mobile UI |
| W5 | 6–8 ngày | Adoption, Health, Preferences chia lane |
| W6 | 4–5 ngày | Theo module sau shared state contract |
| W7 | 5–7 ngày | Android/iOS song song sau parity |
| W8 | 4–6 ngày | E2E, security và performance song song có kiểm soát |
| W9 | 2–3 ngày | Sau tất cả gate |

Tổng effort khoảng **41–56 người-ngày**. Lịch thực tế phụ thuộc việc baseline dirty được checkpoint nhanh đến đâu và quyết định Adoption/feature flag ở W0.

## 10. Definition of Done toàn chương trình

- 32/32 canonical screen đã review và có runtime evidence.
- 10/10 detail/interaction có behavior thật; không còn placeholder/hard-coded production data.
- 28/28 contextual state có owning-screen trigger, recovery và test.
- 8/8 Rescue flag-off variant fail-closed đúng contract.
- 21/21 Full Responsive + 21/21 Proportional Scaling + 8/8 stress pass.
- Cụm bottom navigation không drift trên bất kỳ main screen nào; icon Rescue đúng repo asset.
- Zero overflow, clipping, text wrap vô nghĩa, CTA bị che, card collision hoặc safe-area violation.
- Zero enabled CTA thiếu handler/destination.
- Business logic, owner permission, API contract và data model đã regression pass.
- Android release và hosted iOS compile/render/accessibility proof pass.
- 0 P0/P1 mở; P2 residual risk có owner và explicit approval.
- Traceability/evidence manifest đầy đủ, hash-verified và không chứa dữ liệu nhạy cảm.

## 11. Stop conditions

Dừng wave, không chuyển sang wave sau khi:

- Baseline chưa checkpoint hoặc protected-path drift chưa được owner duyệt.
- SRS/Figma/runtime còn mâu thuẫn làm thay đổi business behavior.
- Cùng failure tái diễn sau một correction có evidence.
- Feature flag, auth, privacy, billing, credential hoặc production scope cần quyền mới.
- Android/iOS critical gate fail, dù design/golden đã pass.
- Có P0/P1, data-loss, location/contact leak hoặc owner-bypass.

