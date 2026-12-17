# PawMate Day 4 Phase 1 Regression Status

Ngày: 2026-07-08

Cập nhật: 2026-07-09 - P1-01 Onboarding, P1-02 Login, P1-03 Register, P1-04 OTP Verification và P1-15 Notification Center được rebuild theo v0.27 và có focused widget regression.

## Mục tiêu slice

Khóa phần app shell và auth-to-home route trước khi rebuild UI Phase 1 theo Figma v0.27.

## Impact được cover trong slice này

| Impact ID | Trạng thái | Test / Proof |
|---|---|---|
| `P1-01/P1-03` Onboarding -> Register | Covered | `mobile/test/widget_test.dart`: onboarding v0.27 lưu `onboarding_draft` vào SharedPreferences và mở `/auth/register` |
| `P1-IM-002` Login -> Home | Covered | `mobile/test/features/auth/login_screen_test.dart`: login success routes to Phase 1 Home at `/pets` |
| `P1-02` Login error handling | Covered | `mobile/test/features/auth/login_screen_test.dart`: API error hiển thị inline trên login, không lưu session và không route sai |
| `P1-03` Register -> OTP | Covered | `mobile/test/features/auth/register_screen_test.dart`: register v0.27 form validate điều khoản, gọi API và route `/auth/otp?email=...` |
| `P1-IM-005` OTP Verification -> Home | Covered | Backend `verifyEmail` trả session; mobile OTP lưu session và route `/pets`; `mobile/test/features/auth/otp_screen_test.dart` cover success, content shell và inline error |
| `P1-IM-007` Home -> Pet list/detail | Covered | `mobile/test/features/pets/pet_navigation_test.dart`: `/pets` giữ Home/P1-07; `Xem thêm` mở `/pets/list`; tap pet avatar/card mở `/pets/:id` |
| `P1-IM-008` Home -> Pet Form | Covered | `mobile/test/features/pets/pet_navigation_test.dart`: empty Home/Pet CTA `Thêm thú cưng` mở `/pets/create` |
| `P1-IM-009` Pet List -> Pet Form | Covered | `mobile/test/features/pets/pet_navigation_test.dart`: `/pets/list` có add card mở `/pets/create` |
| `P1-IM-010` Pet Form -> Pet detail/list refresh | Covered | `mobile/test/features/pets/pet_navigation_test.dart` + `pet_list_provider_test.dart`: lưu form thêm pet vào shared list và route `/pets/:id`; back/list context dùng `/pets/list` |
| `P1-IM-011` Home -> Vet | Covered | `mobile/test/features/pets/pet_navigation_test.dart`: Home header search -> `/vets/list`, `Gọi ngay` -> `/vets/map`, nearby clinic card -> `/vets/pethome-q7` |
| `P1-IM-017` Home -> Health | Covered | `mobile/test/features/pets/pet_navigation_test.dart`: health reminder card -> `/health`, CTA `Xác nhận` -> `/health/reminders` |
| `P1-IM-018` Health Timeline -> Add Health Event | Covered | `mobile/test/features/health/health_timeline_screen_test.dart`: P1-12 FAB mở `/health/events/new?petId=...`, P1-13 hiển thị form task riêng |
| `P1-IM-019` Add Health Event -> Health Timeline | Covered | `mobile/test/features/health/health_timeline_screen_test.dart`: P1-13 submit gọi health API, invalidate shared providers rồi quay về `/health` |
| `P1-IM-020` Header bell / push -> Notification Center | Covered | `mobile/test/features/notifications/notification_center_screen_test.dart`: `/notifications` render P1-15 shell, filter, quiet-hours card, empty state và bottom nav active `Profile` |
| `P1-IM-021` Notification Center -> Target screen | Covered | `mobile/test/features/notifications/notification_center_screen_test.dart`: tap notification unread gọi `markRead` rồi route tới target theo notification type |

## Test mới

1. `bottom nav keeps Phase 1 shell labels and routes`
   - Kiểm 5 tab đúng: `Home / Vet / Health / Rescue / Profile`.
   - Kiểm route đích:
     - Home -> `/pets`
     - Vet -> `/vets/list`
     - Health -> `/health`
     - Rescue -> `/rescue`
     - Profile -> `/profile`

2. `bottom nav uses v0.27 icon assets and active colors`
   - Kiểm Flutter dùng asset icon v0.27 tại `assets/icons/navigation/*.png`.
   - Kiểm active tab có icon/text trắng.
   - Kiểm inactive icon dùng terracotta line-art và label nâu.
   - Tap `Rescue` để chứng minh active state đổi đúng, không đổi route contract.

3. `login success routes to Phase 1 Home at /pets`
   - Fake `AuthApi.login` trả session thành công.
   - Fake `AuthSessionStore.save` xác nhận session được lưu.
   - `SharedPreferences.hasActiveSession` được set `true`.
   - UI route chuyển tới `/pets`.

4. `OTP success saves returned session and routes to /pets`
   - Fake `AuthApi.verifyEmail` trả `VerifyEmailResponse` có `AuthSession`.
   - Fake `AuthSessionStore.save` xác nhận session được lưu.
   - `SharedPreferences.hasActiveSession` được set `true`.
   - UI route chuyển tới `/pets`, không quay lại Login.
    - P1-04 update 2026-07-09 bổ sung:
      - `OTP screen shows v0.27 verification content and disabled CTA`: kiểm header `Xác minh tài khoản`, title `Xác minh mã OTP`, masked destination, system-ready note và CTA disabled khi chưa đủ mã.
      - `OTP API error is shown inline and keeps user on OTP screen`: fake API trả lỗi, màn hiển thị inline `Mã OTP không chính xác. Vui lòng thử lại.` và không route sang Home.

4a. `renders onboarding flow shell`
    - Kiểm P1-01 hiển thị hero, title `Hãy cùng làm quen với bạn thân của bạn`, các field `TÊN THÚ CƯNG / GIỐNG / TUỔI (NĂM)` và CTA `Tiếp tục`.

4b. `onboarding continue stores draft and opens register`
    - Nhập pet name/breed/age ở P1-01.
    - Tap `Tiếp tục`, route sang P1-03 Register.
    - SharedPreferences lưu `onboardingDraftPetName`, `onboardingDraftBreed`, `onboardingDraftAge`.

4c. `login shows v0.27 content and keeps API error inline`
    - Kiểm P1-02 hiển thị title/copy v0.27.
    - Fake API trả lỗi login, màn giữ nguyên Login, không lưu session, lỗi hiển thị inline.

4d. `register screen renders v0.27 form and terms validation`
    - Kiểm P1-03 có Email, Số điện thoại, Mật khẩu, Nhập lại mật khẩu.
    - Form hợp lệ nhưng chưa tick điều khoản thì hiển thị cảnh báo điều khoản.

4e. `register success routes to OTP with email`
    - Fake API register pass.
    - Tick điều khoản, submit route sang `/auth/otp?email=...`.
    - Kiểm email truyền sang OTP route đúng.

5. `Pet home at /pets opens selected pet detail from a pet card`
    - Fake backend pet list trả hai hồ sơ.
    - `/pets` hiển thị Home header v0.27 và pet avatar carousel.
    - Tap avatar `Mochi` route tới `/pets/mochi`.

6. `Pet home view-all opens P1-05 pet list route`
   - Fake backend pet list trả nhiều hồ sơ.
   - `/pets` giữ vai trò P1-07 Home.
   - Tap `Xem thêm` trong Home route tới `/pets/list`.
   - `/pets/list` hiển thị màn P1-05 Pet List với featured pet card và grid pet/add-card.

7. `P1-05 pet list opens pet detail and create form`
   - Fake backend pet list trả hai hồ sơ.
   - `/pets/list` hiển thị P1-05 Pet List.
   - Tap featured pet route tới `/pets/mochi`.
   - Quay lại `/pets/list`, scroll tới add card và tap để route `/pets/create`.

8. `Pet home add CTA opens pet form at /pets/create`
   - Fake backend pet list rỗng.
   - Empty state hiển thị `Thêm thú cưng`.
   - Tap CTA route tới `/pets/create`.

9. `Pet form save adds pet and routes to the created detail`
   - Nhập form hợp lệ.
   - `petListProvider` có thêm pet mới.
   - UI route tới `/pets/<created_id>`.

10. `Pet home vet shortcut opens vet list`
    - Fake backend pet list trả một hồ sơ.
    - Tap search action trong Home header.
    - UI route tới `/vets/list`.

11. `Pet home find vet shortcut opens vet finder map`
    - Tap CTA `Gọi ngay` trong card phòng khám gần bạn.
    - UI route tới `/vets/map`.

12. `Pet home nearby clinic card opens vet detail`
    - Tap card `PetHome Q7`.
    - UI route tới `/vets/pethome-q7`.

13. `Pet home health reminder card opens health timeline`
    - Tap card `Lịch nhắc sức khỏe`.
    - UI route tới `/health`.

14. `Pet home reminder CTA opens reminder calendar`
    - Tap CTA `Xác nhận`.
    - UI route tới `/health/reminders`.

15. `Pet home entry cards stay readable on compact large text`
    - Viewport `320x568`, text scale `1.3`.
    - Kiểm `Chào buổi sáng, Nam!`, `Gọi ngay`, `LỊCH NHẮC SỨC KHỎE`, `PetHome Q7` không gây Flutter overflow.

16. `Pet form blocks submit and shows required validation`
    - Tap `Lưu hồ sơ` khi thiếu tên.
    - Form giữ nguyên màn `Hồ sơ thú cưng` và hiển thị `Vui lòng nhập tên`.

17. `Pet form stays readable on compact large text`
    - Viewport `320x568`, text scale `1.3`.
    - Kiểm header, fixed CTA và form không gây Flutter overflow.

18. `renders v0.27 health timeline shell without mobile overflow`
    - Viewport `390x844`, text scale `1.1`.
    - Kiểm header pet `Mochi`, title `Sức khỏe`, reminder hero, filter chips, timeline cards và bottom nav active `Health`.
    - Kiểm không phát sinh Flutter overflow trên layout P1-12.

19. `renders v0.27 reminder calendar shell without mobile overflow`
    - Viewport `390x844`, text scale `1.1`.
    - Kiểm header `Lịch nhắc nhở`, banner bật thông báo, week strip, section `Lịch hôm nay`, overdue badge `TRỄ HẠN`, card lịch nhắc và bottom nav active `Health`.
    - Scroll xuống card dưới để kiểm layout lazy-list không bị overflow.

20. `renders v0.27 profile shell without mobile overflow`
    - Viewport `390x844`, text scale `1.1`.
    - Kiểm profile hero `Owner QA`, section `Thú cưng của tôi`, group `CÀI ĐẶT HỆ THỐNG`, logout row và bottom nav active `Profile`.
    - Scroll qua lazy list để kiểm layout dưới màn hình không bị Flutter overflow.

21. `health timeline opens P1-13 and creates a backend-backed event`
    - Từ P1-12 `/health`, tap FAB `+`.
    - Route mở P1-13 `/health/events/new?petId=<selected_pet_id>`.
    - Nhập ghi chú, tap CTA fixed `Lưu sự kiện`.
    - Fake API nhận đúng token, `petId`, event type và note; UI quay về `/health`.

22. `P1-13 add health event screen stays usable with keyboard open`
    - Viewport `390x844`, mở keyboard trên input ghi chú.
    - Kiểm form task riêng không có bottom nav, CTA fixed không che nội dung, không phát sinh Flutter overflow.

23. `P1-15 notification center renders v0.27 shell and groups items`
    - Viewport `390x844`.
    - Kiểm header `Thông báo`, settings icon, filter chip `Tất cả / Sức khỏe / Thú y / Cứu hộ`, quiet-hours card và group `HÔM NAY / TRƯỚC ĐÓ`.
    - Kiểm bottom nav active `Profile` theo export native v0.27.

24. `P1-15 filters notification items by category`
    - Tap chip `Cứu hộ`.
    - Kiểm chỉ còn notification rescue, health item bị ẩn khỏi list.

25. `P1-15 taps notification, marks read, and routes to target`
    - Tap notification unread loại health/reminder.
    - Fake API nhận `markRead(notificationId)`.
    - UI route tới `/health/reminders`.

26. `P1-15 empty state follows ST-24 recovery actions`
    - Fake notification list rỗng.
    - Kiểm empty copy `Chưa có thông báo mới`, CTA `Quản lý thông báo`, link `Về trang cá nhân`.
    - Tap recovery action route về `/profile`.

## Figma verification

- Figma MCP connected to file `Pawmate Desgin`.
- Current selected node is still `382:87269`, text `Xác minh mã OTP`.
- Current page is `PawMate Stitch Intake` (`2:2`); viewport is not enough to identify bottom-nav node.
- Bottom nav v0.27 selection is still not available, but blocker is resolved via exported native frame proof:
  - P1-07 native frame `382:87373`, exported to `docs/design/artifacts/day4_figma_proof/p1-07-v027-home-screen-382-87373.png`.
  - P2-01 native frame `382:88033`, exported to `docs/design/artifacts/day4_figma_proof/p2-01-v027-rescue-home-382-88033.png`.
  - Bottom nav crop: `docs/design/artifacts/day4_figma_proof/p1-07-v027-bottom-nav-full-crop-382-87373.png`.
  - Full active-state nav proof: `docs/design/artifacts/native_editable_v027_full/qa-bottom-nav-image-assets-v5-37474644-clean-full-nav.png`.
- Detailed proof: `docs/engineering/day4_figma_v027_proof.md`.
- Flutter bottom nav style has been updated against this proof:
  - Generated clean transparent nav assets from Stitch source images into `mobile/assets/icons/navigation/`.
  - `PawMateBottomNav` now uses the v0.27 icon assets, solid terracotta active tab, white active icon/text, terracotta inactive icons, and dark inactive labels.
  - Route contract remains unchanged: Home `/pets`, Vet `/vets/list`, Health `/health`, Rescue `/rescue`, Profile `/profile`.

## SRS/code gap đã xử lý

`P1-IM-005` trong matrix mô tả `P1-04 OTP Verification -> P1-07 Home Screen`. Trước khi xử lý blocker, `OtpScreen` chỉ có nhánh quay về Login verified message:

```dart
context.go('/auth/login?email=${Uri.encodeComponent(_email)}&verified=1');
```

Nhánh này hiện vẫn được giữ làm fallback khi backend cũ không trả session.

Quyết định Day 4:

- Đổi backend contract để `verifyEmail` vẫn trả legacy fields (`userId`, `email`, `message`) và bổ sung session fields (`user`, `accessToken`, `refreshToken`, expiry).
- Mobile parse session trong `VerifyEmailResponse`.
- Nếu backend trả session, OTP success lưu session rồi route thẳng `/pets`.
- Nếu backend cũ chưa trả session, mobile giữ fallback cũ về Login verified message để tránh breaking flow.

Regression proof:

- Backend service/route tests xác nhận verify-email response có session.
- Mobile OTP widget test xác nhận session được lưu và route tới `/pets`.

P1-04 OTP Verification visual/state update 2026-07-09:

- Rewrite `OtpScreen` theo native export v0.27 `P1-04 OTP Verification`.
- UI mới gồm header back/title, verification illustration, title `Xác minh mã OTP`, mô tả masked destination, 6 OTP boxes, inline error area, resend countdown, system-ready note và fixed CTA `Xác minh`.
- CTA `Xác minh` là đường submit chính; bỏ auto-submit khi nhập đủ 6 số để tránh race giữa OTP completion và button action.
- Error từ API được giữ inline trên màn hình thay vì chỉ hiện SnackBar.
- Fallback thiếu email vẫn route về đăng ký để user lấy lại mã xác minh.

Home cross-module gap xử lý trong slice tiếp theo:

- Thêm `_HomeEntrySection` vào `PetListScreen` để `/pets` có các entry point theo SRS `07_Home_Screen`.
- Mapping đã chốt theo `Impact_Matrix`:
  - `Tìm bác sĩ` -> `/vets/map` (`P1-IM-011`).
  - Nearby clinic card `PetHome Q7` -> `/vets/pethome-q7` (`P1-IM-011`).
  - Health reminder card -> `/health` (`P1-IM-017`).
  - CTA `Đặt lịch ngay` -> `/health/reminders` (`P1-IM-017`).
- Đổi body non-empty của `PetListScreen` sang `CustomScrollView`/sliver để tránh overflow trên viewport nhỏ và text scale lớn.

Visual-alignment update 2026-07-09:

- Thay AppBar cũ `Thú cưng của tôi` bằng Home header v0.27: logo PawMate, search, notification, avatar.
- Thêm greeting `Chào buổi sáng, Nam!` và subtitle theo mockup P1-07.
- Thêm pet avatar carousel gồm status badge `KHỎE` / `CẦN TIÊM` và tile `Thêm`; bỏ floating action button thêm thú cưng dư thừa khỏi Home non-empty state.
- Làm lại health reminder card theo copy v0.27: `LỊCH NHẮC SỨC KHỎE`, `Tiêm ngừa cho Bắp`, `Xác nhận`, `Để sau`.
- Thêm emergency rescue banner `TIN KHẨN CẤP`.
- Làm lại cụm card dưới: `PetHome Q7` + CTA `Gọi ngay` và adoption teaser visual `NHẬN NUÔI` / `Xem thêm`.
- Adoption teaser hiện là visual-only, chưa wire route vì Phase 2 adoption route/data contract chưa được mở trong Day 4 slice.

P1-06 Pet Form update 2026-07-09:

- Rewrite `CreatePetScreen` theo screenshot v0.27 `P1-06 Pet Form`.
- Header đổi về `Hồ sơ thú cưng` với back button rõ, không dùng AppBar generic `Thêm thú cưng`.
- Avatar upload dùng circular picker + camera affordance.
- Loài dùng segmented control `Chó / Mèo / Khác`, bỏ các option không có trong design khỏi UI.
- Form fields theo design: `Tên thú cưng *`, `Giống loài`, `Ngày sinh`, `Cân nặng (kg)`, `Màu lông`, `Số Microchip (nếu có)`.
- CTA `Lưu hồ sơ` được đặt fixed trong bottom safe area, không che content vì body có scroll và bottom spacer.
- Data contract không đổi: submit vẫn tạo `PetProfile` qua `petListProvider`, route tới `/pets/<created_id>`, các field không có trong UI dùng default an toàn (`gender=unknown`, `healthStatus=healthy`, `isNeutered=false`).

P1-08 Vet Finder Map update 2026-07-09:

- Rewrite `VetMapScreen` theo screenshot v0.27 `P1-08 Vet Finder Map` với map stack thay cho page cuộn cũ.
- App shell không đổi: bottom nav vẫn active Vet qua route contract `/vets/list`; route map vẫn là `/vets/map`.
- Top content gồm PawMate header, notification/avatar affordance, search pill `Tìm phòng khám, bác sĩ...`, filter chip row `Gần nhất / 24/7 / Đang mở / 5 km / Đánh giá 4+`.
- Location strip `Bật định vị để tìm phòng khám gần nhất` gọi lại `vetMapProvider.refresh(forceLocationRefresh: true)`.
- Map layer giữ `vetMapCanvasBuilderProvider`, marker tap vẫn mở `VetPreviewSheet`.
- Bottom preview panel cố định hiển thị clinic gần nhất, rating, trạng thái mở cửa, địa chỉ, feature chips và CTA `Gọi ngay / Chỉ đường / Chi tiết`.
- State coverage giữ nguyên provider contract: loading, permission denied, location disabled, empty, error, ready.
- Thêm regression test viewport mobile `390x844` và text scale `1.1` với tên/địa chỉ dài để bắt overflow; panel max height tăng nhẹ để tránh overflow 2px ở bottom sheet.

P1-09 Vet List update 2026-07-09:

- Rewrite `VetListScreen` theo screenshot v0.27 `P1-09 Vet List`, bỏ hero copy marketing cũ.
- App shell không đổi: route vẫn là `/vets/list`, bottom nav active Vet, card tap vẫn đi `/vets/<id>`, map preview/FAB đi `/vets/map`.
- Top content gồm centered PawMate header, avatar affordance, search field `Tìm kiếm thú y...`, filter menu, và chip row `Gần nhất / 24/7 / Đang mở`.
- Thêm map preview tappable `Xem trên bản đồ` + count badge `N Phòng khám`.
- Thêm location prompt `Đang cập nhật vị trí...` + CTA `CÀI ĐẶT`.
- Làm lại result header `N KẾT QUẢ` và vet card compact theo v0.27: thumbnail, clinic name, rating badge, address, status/distance, service chips, location/review metadata.
- State coverage cũ giữ nguyên: loading, empty, error, pagination `Xem thêm`, pull-to-refresh.
- Thêm regression test viewport `390x844` text scale `1.1` cho shell P1-09 và giữ test compact text scale `1.3`.

P1-10 Vet Detail update 2026-07-09:

- Rewrite `VetDetailScreen` theo screenshot v0.27 `P1-10 Vet Detail`.
- Giữ route/data contract: `/vets/:id`, `vetDetailProvider`, `vetReviewListProvider`, write-review flow và action `launchVetCall` / `launchVetDirections`.
- Detail screen ẩn bottom nav như task/detail screen, thay bằng CTA fixed `Chỉ đường / Gọi ngay` ở đáy màn hình.
- Top content gồm header centered `PawMate`, back/share affordance, hero clinic visual, rating badge, tên phòng khám, trạng thái, quick facts, address card và section `Dịch vụ cung cấp`.
- Nút `Viết đánh giá` giữ trong nội dung cuộn; test được cập nhật để scroll tới nút trước khi tap.
- Sửa overflow ở quick-facts metric tile bằng height/padding/font scale an toàn hơn cho text scale lớn.
- Thêm regression test viewport `390x844` text scale `1.1` cho shell P1-10 và giữ compact large-text proof.

P1-12 Health Timeline update 2026-07-09:

- Rewrite `HealthTimelineScreen` theo screenshot v0.27 `P1-12 Health Timeline`.
- Giữ route/data contract: `/health`, `healthRecordListProvider`, `upcomingRemindersProvider`, add-event sheet và route `/health/reminders`.
- Top content gồm pet profile header, trạng thái sức khỏe, settings/notification affordance, title lớn `Sức khỏe`.
- Đổi reminder list cũ thành hero card `NHẮC NHỞ SẮP TỚI`, lấy lịch nhắc gần nhất từ backend provider và vẫn hiển thị fallback/loading/error.
- Làm lại filter row dạng horizontal pill: `Tất cả / Vaccine / Cân nặng / Thuốc / Tẩy giun / Dị ứng`.
- Làm lại timeline cards với icon rail, card trắng, status badge `THÀNH CÔNG`, metadata pills và spacing giống v0.27 hơn.
- Giữ bottom nav active Health, compact FAB `+` trên mobile, extended FAB `Thêm sự kiện` trên viewport rộng để không phá test/UX hiện có.
- Thêm regression test viewport `390x844` text scale `1.1` cho shell P1-12 và giữ test keyboard/add-event hiện có.

P1-13 Add Health Event update 2026-07-09:

- Decision: tách `P1-13 Add Health Event` khỏi bottom sheet cũ thành route task/form riêng `/health/events/new`.
- Lý do: SRS và screenshot v0.27 mô tả một màn form độc lập có back/header, selector thú cưng, option thêm thú cưng, loại sự kiện, ngày/giờ, phòng khám, ghi chú và CTA fixed; task/form screen không nên giữ bottom nav.
- Route mở từ P1-12 `/health`, có optional query `petId` để giữ selected pet context.
- Form lưu qua `healthRecordApiProvider.createRecord`, dùng `healthRecordAccessTokenProvider`, invalidate timeline/reminder providers rồi quay về `/health`.
- Error từ API hiển thị inline và giữ draft trên màn, không tự mất dữ liệu người dùng.
- Thêm regression test cho happy path backend-backed event và trạng thái keyboard/fixed CTA.

P1-15 Notification Center update 2026-07-09:

- Rewrite `NotificationCenterScreen` theo native export v0.27 `P1-15 Notification Center`.
- Giữ route/data contract: `/notifications`, `notificationListProvider`, `notificationApiProvider`, `markRead`, `markAllRead`, `dismiss`.
- Bottom nav active `Profile` theo design v0.27; route vẫn hỗ trợ optional `returnTo` để back không bị kẹt khi mở từ header bell/push.
- UI mới gồm header back/title/settings, filter chips `Tất cả / Sức khỏe / Thú y / Cứu hộ`, quiet-hours card, grouped cards `HÔM NAY / TRƯỚC ĐÓ`, unread dot, dismiss action và mark-all-read action.
- Empty state bám ST-24: copy `Chưa có thông báo mới`, CTA `Quản lý thông báo`, link `Về trang cá nhân`.
- Tap notification unread gọi `markRead` trước rồi route theo type: health/reminder -> `/health` hoặc `/health/reminders`, vet -> `/vets/list`, rescue/lost -> `/rescue`, pet fallback -> `/pets/:id`.

P1-14 Reminder Calendar update 2026-07-09:

- Rewrite `ReminderCalendarScreen` theo screenshot v0.27 `P1-14 Reminder Calendar`.
- Giữ route/data contract: `/health/reminders`, `reminderListProvider`, `reminderApiProvider`, create sheet, mark done/delete và invalidate `upcomingRemindersProvider`.
- Top content gồm header `Lịch nhắc nhở`, back về `/health`, filter affordance và banner `Bật thông báo để không bỏ lỡ lịch của bé`.
- Thay full calendar grid cũ bằng week strip ngang, title tháng và điều hướng tháng.
- Làm lại section `Lịch hôm nay` với reminder cards kiểu v0.27: icon tile, time/pet line, overdue card có badge `TRỄ HẠN` và warning copy.
- Giữ pet selector dưới dạng chip nhỏ để không mất khả năng chọn pet và vẫn rõ lịch đang áp dụng cho bé nào.
- Tối ưu responsive padding cho viewport hẹp/text scale lớn; create sheet chuyển ngày/giờ xuống dòng khi thiếu width.
- Thêm regression test viewport `390x844` text scale `1.1` cho shell P1-14 và giữ test keyboard/create reminder hiện có.

P1-16 Profile Screen update 2026-07-09:

- Rewrite `ProfileScreen` theo screenshot v0.27 `P1-16 Profile Screen`.
- Giữ route/data contract: `/profile`, `profileSessionProvider`, `petBackendListProvider`, logout clear session và route `/auth/login`.
- Top content gồm PawMate header, settings affordance và notification affordance.
- Làm lại profile hero card: avatar/edit badge, tên người dùng, email và badge `Verified Owner` / `Chờ xác minh`.
- Làm lại section `Thú cưng của tôi` với pet preview cards; tap pet card vẫn route `/pets/<id>`.
- Làm lại group `CÀI ĐẶT HỆ THỐNG`: `Thông báo`, `Quyền riêng tư & Bảo mật`, `Lịch nhắc`, `Phòng khám gần bạn`, `Đăng xuất khỏi thiết bị`.
- Giữ bottom nav active Profile và thêm regression test viewport `390x844` text scale `1.1`.

P1-05 Pet List blocker resolution 2026-07-09:

- Root cause: `/pets` đã được dùng làm Home/P1-07 sau Login/OTP và bởi bottom nav Home, trong khi P1-05 Pet List cũng đang bị gộp trong cùng `PetListScreen`; vì vậy nếu rewrite P1-05 trực tiếp lên `/pets` sẽ phá route Home.
- Decision: giữ `/pets` là Home/P1-07, tách P1-05 thành route riêng `/pets/list`.
- Implementation:
  - `PetHomeScreen` giữ nội dung P1-07 Home và thêm link `Xem thêm` tới `/pets/list`.
  - `PetListScreen` mới là P1-05 Pet List với featured pet card, pet grid/card và add-card đi `/pets/create`.
  - Router khai báo `/pets/list` trước `/pets/:id` để không bị match nhầm `list` thành pet id.
  - Pet detail back/list CTA chuyển về `/pets/list` thay vì `/pets`.
- UX impact: Home vẫn là entry sau auth; user muốn xem toàn bộ thú cưng đi qua `Xem thêm`; pet form/detail không bị mất ngữ cảnh list.

## Verification đã chạy

- Runtime screenshot proof for P1-01..P1-04:
  - `flutter test --no-pub test/visual/phase1_auth_screenshot_proof_test.dart`: pass, captures 7 screenshots at `390x844`; proof log `D:\My Playground\PawMate\temp\proof\phase1_auth_screenshot_proof_test_20260709_1850.log`.
  - Output folder: `D:\My Playground\PawMate\temp\proof\screenshots\day4_phase1_auth\`.
  - Captured files: `p1-01-onboarding.png`, `p1-02-login.png`, `p1-02-login-error.png`, `p1-03-register-top.png`, `p1-03-register-terms-error.png`, `p1-04-otp.png`, `p1-04-otp-error.png`.
  - Visual check: `p1-04-otp-error.png` no longer shows duplicate SnackBar over the fixed CTA; OTP API error stays inline.
  - Test support loads auth assets and Material Icons explicitly, and disables Google Fonts runtime fetching to catch missing local font assets.
- Font/token hardening:
  - Replaced unsupported `FontWeight.w800` / `FontWeight.w900` usages in `mobile/lib/**/*.dart` with `FontWeight.w700`, matching `docs/design/day1_design_system.md` and available Be Vietnam Pro assets.
  - `rg -n "FontWeight\.w(800|900)" mobile/lib` returns no matches.
- Latest full gates after screenshot proof:
  - `flutter analyze --no-pub`: pass, no issues; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_analyze_after_screenshot_proof_20260709_1854.log`.
  - `flutter test --no-pub`: pass, 82 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_test_no_pub_after_screenshot_proof_20260709_1854.log`.
  - `flutter test`: pass, 82 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_test_with_pub_after_screenshot_proof_20260709_1855.log`.
  - Backend `npm test -- --silent`: pass, 15 suites / 70 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_backend_test_after_screenshot_proof_20260709_1855.log`.
  - Backend `npm run build`: pass; proof log `D:\My Playground\PawMate\temp\proof\day4_backend_build_after_screenshot_proof_20260709_1855.log`.
  - Backend `npm run lint -- --quiet`: pass; proof log `D:\My Playground\PawMate\temp\proof\day4_backend_lint_after_screenshot_proof_20260709_1855.log`.
  - `git diff --check`: exit 0, no whitespace errors; only CRLF conversion warnings on existing Windows working-copy files; proof log `D:\My Playground\PawMate\temp\proof\day4_git_diff_check_after_screenshot_proof_20260709_1856.log`.
- `flutter test`: pass, 71 tests; `pub get` chạy được qua junction `D:\mp`.
- `flutter test --no-pub test/core/widgets/pawmate_bottom_nav_accessibility_test.dart`: pass, 3 tests.
- `flutter test test/features/auth/login_screen_test.dart`: pass.
- `flutter test test/features/auth/otp_screen_test.dart`: pass.
- `flutter test --no-pub test/features/pets/pet_navigation_test.dart`: pass, 13 tests.
- `flutter test --no-pub test/features/profile/profile_screen_test.dart`: pass, 2 tests.
- `flutter test --no-pub test/features/health/health_timeline_screen_test.dart`: pass, 6 tests.
- `flutter test --no-pub test/features/health`: pass, 6 tests.
- `flutter test --no-pub test/features/reminders/reminder_calendar_screen_test.dart`: pass, 3 tests.
- `flutter test --no-pub test/features/reminders`: pass, 6 tests.
- `flutter test --no-pub test/features/vets/vet_map_screen_test.dart`: pass, 10 tests.
- `flutter test --no-pub test/features/vets/vet_screens_test.dart`: pass, 15 tests.
- `flutter test --no-pub test/features/vets`: pass, 31 tests.
- `flutter test test/features/pets/pet_navigation_test.dart test/features/pets/pet_list_provider_test.dart`: pass, 6 tests.
- `flutter test --no-pub`: pass, 71 tests.
- `flutter analyze --no-pub`: pass, no issues.
- `flutter test --no-pub test/features/health/health_timeline_screen_test.dart`: pass, 6 tests; proof log `D:\My Playground\PawMate\temp\proof\p1_13_health_tests_20260709_153345.log`.
- `flutter analyze --no-pub`: pass, no issues; proof log `D:\My Playground\PawMate\temp\proof\p1_13_flutter_analyze_20260709_153328.log`.
- `flutter test --no-pub`: pass, 71 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_test_full_20260709_153408.log`.
- `flutter test --no-pub test/features/notifications/notification_center_screen_test.dart`: pass, 4 tests; proof log `D:\My Playground\PawMate\temp\proof\p1_15_notification_tests_20260709_164534.log`.
- `flutter analyze --no-pub`: pass, no issues; proof log `D:\My Playground\PawMate\temp\proof\p1_15_flutter_analyze_20260709_164549.log`.
- `flutter test --no-pub`: pass, 75 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_test_full_after_p1_15_20260709_164612.log`.
- `flutter test`: pass, 75 tests; proof log `D:\My Playground\PawMate\temp\proof\flutter_test_full_with_pub_after_p1_15_20260709_164821.log`.
- `git diff --check`: exit 0; only CRLF conversion warnings on existing Windows working-copy files; proof log `D:\My Playground\PawMate\temp\proof\git_diff_check_after_p1_15_20260709_164821.log`.
- Backend sanity after P1-15: pass; proof logs:
  - `D:\My Playground\PawMate\temp\proof\backend_test_after_p1_15_20260709_164821.log` - 15 suites / 70 tests pass.
  - `D:\My Playground\PawMate\temp\proof\backend_build_after_p1_15_20260709_164821.log` - build pass.
  - `D:\My Playground\PawMate\temp\proof\backend_lint_after_p1_15_20260709_164821.log` - lint pass.
- `flutter test --no-pub test/features/auth/otp_screen_test.dart`: pass, 3 tests; proof log `D:\My Playground\PawMate\temp\proof\p1_04_otp_tests_20260709_1718.log`.
- `flutter analyze --no-pub`: pass, no issues; proof log `D:\My Playground\PawMate\temp\proof\p1_04_flutter_analyze_20260709_1720.log`.
- `flutter test --no-pub`: pass, 77 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_test_full_after_p1_04_20260709_1720.log`.
- `flutter test`: pass, 77 tests; proof log `D:\My Playground\PawMate\temp\proof\flutter_test_full_with_pub_after_p1_04_20260709_1724.log`.
- `git diff --check`: exit 0; only CRLF conversion warnings on existing Windows working-copy files; proof log `D:\My Playground\PawMate\temp\proof\git_diff_check_after_p1_04_20260709_1722.log`.
- Backend sanity after P1-04: pass; proof logs:
  - `D:\My Playground\PawMate\temp\proof\backend_test_after_p1_04_20260709_1724.log` - 15 suites / 70 tests pass.
  - `D:\My Playground\PawMate\temp\proof\backend_build_after_p1_04_20260709_1724.log` - build pass.
  - `D:\My Playground\PawMate\temp\proof\backend_lint_after_p1_04_20260709_1724.log` - lint pass.
- `flutter test --no-pub test/widget_test.dart test/features/auth/login_screen_test.dart test/features/auth/register_screen_test.dart test/features/auth/otp_screen_test.dart`: pass, 10 tests; proof log `D:\My Playground\PawMate\temp\proof\p1_01_to_p1_04_auth_tests_after_register_fix_20260709_1732.log`.
- `flutter analyze --no-pub`: pass, no issues; proof log `D:\My Playground\PawMate\temp\proof\p1_01_to_p1_04_flutter_analyze_after_register_20260709_1732.log`.
- `flutter test --no-pub`: pass, 81 tests; proof log `D:\My Playground\PawMate\temp\proof\day4_flutter_test_full_after_auth_register_20260709_1732.log`.
- `flutter test`: pass, 81 tests; proof log `D:\My Playground\PawMate\temp\proof\flutter_test_full_with_pub_after_auth_register_20260709_1733.log`.
- `git diff --check`: exit 0; only CRLF conversion warnings on existing Windows working-copy files; proof log `D:\My Playground\PawMate\temp\proof\git_diff_check_after_auth_register_20260709_1733.log`.
- Backend sanity after auth/onboarding slice: pass; proof logs:
  - `D:\My Playground\PawMate\temp\proof\backend_test_after_auth_slice_20260709_1734.log` - 15 suites / 70 tests pass.
  - `D:\My Playground\PawMate\temp\proof\backend_build_after_auth_slice_20260709_1734.log` - build pass.
  - `D:\My Playground\PawMate\temp\proof\backend_lint_after_auth_slice_20260709_1734.log` - lint pass.
- `flutter test`: pass, 71 tests; proof log `D:\My Playground\PawMate\temp\proof\flutter_test_full_20260709_143113.log`.
- `git diff --check`: exit 0; only CRLF conversion warnings on existing Windows working-copy files; proof log `D:\My Playground\PawMate\temp\proof\git_diff_check_20260709_143148.log`.
- Backend sanity đã pass trong cùng lượt Day 4; P1-14 không chạm backend:
  - `npm test -- --silent`: pass, 15 suites / 70 tests.
  - `npm run build`: pass.
  - `npm run lint -- --quiet`: pass.
- `git diff --check`: no whitespace errors; only CRLF warnings on existing Windows working-copy files.

## Blocker môi trường còn lại

- Không còn blocker test active trong slice này.
- Lỗi Windows Developer Mode/symlink trước đó không tái hiện khi chạy từ workspace qua junction `D:\mp`; direct `flutter test` đã pass.
- Vẫn nên giữ `--no-pub` cho các focused rerun nhanh sau khi dependencies đã resolved để giảm thời gian chạy.

## Next slice đề xuất

P1-01 đến P1-04 auth/onboarding, P1-05 blocker, P1-13 route/form gap, P1-15 Notification Center và runtime screenshot proof P1-01..P1-04 đã xử lý. Slice tiếp theo nên chuyển sang Phase 2 contract trước khi wire UI mới:

- Day 5 nên mở Phase 2 Rescue/Adoption route-data contract.
- Không wire Home adoption teaser hoặc mở rộng Rescue UI trước khi khóa domain model, route map, permission, state/error contract và regression matrix từ SRS Phase 2.
