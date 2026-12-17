# PawMate SRS v0.19 - Design Aligned Ready Pack

## 1. Purpose
Rewrite the old SRS using the old screen-based template while aligning field names, UI copy, screen flow, permission rules, and error states with `PawMate Stitch Flow Map v0.19 - Separated Arrow Lanes` and `PawMate State Coverage v0.16 - Offline Error Empty Loading`.

## 2. Source Of Truth
- Flow map: `PawMate Stitch Flow Map v0.19 - Separated Arrow Lanes`, node `264:4200`.
- State board: `PawMate State Coverage v0.16 - Offline Error Empty Loading`, node `257:3177`.
- Old template: `docs/product/PawMate_SRS_Phase2_RescueFirst_v0_14-05-2026.xlsx`.
- Design text snapshot: `temp/qa/pawmate_v019_srs_design_text_snapshot.md`.

## 3. Template Rule
Each screen sheet keeps: Overview, Pre-cond, Trigger, Business Description with Impact, Layout man hinh, Data/API intent, Main Flow, Alternate/Error Flow, Acceptance Criteria, QA/Accessibility Notes.

## 4. Global Rules
- Giữ app shell Phase 1: Home / Vet / Health / Rescue / Profile. Không đổi CTA navigation trong SRS.
- Không public exact address, private phone/email, payment info, EXIF GPS, hoặc identity chưa được đồng ý.
- Rescue status labels: `Chưa thấy` and `Đã thấy` only.
- No separate visible sighting-report primary flow; community interaction is comment/discussion with text, image, and video.
- Owner-only: only case owner can change official rescue status.

## 5. Screen Requirements Summary

### P1-01 Onboarding - Onboarding pet intro
- Phase/cluster: Phase 1 / Auth / first run
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User launches PawMate for the first time or resets onboarding.
- Permission: Unauthenticated or first-run user; camera/photo permission optional.
- Flow: Open onboarding -> Enter pet name, breed/species, and age -> Tap Tiếp tục
- Error/state refs: ST-01, ST-02
- Acceptance: Required fields block progress; draft does not leak before auth.

### P1-02 Login Screen - Login
- Phase/cluster: Phase 1 / Auth / first run
- Impact: affects account security and access to private owner features.
- Trigger: User chooses Đăng nhập or arrives after onboarding.
- Permission: Unauthenticated user only; successful auth creates private session.
- Flow: Enter email/password -> Tap Đăng nhập -> On success route to Home -> Tap Đăng ký ngay for Register
- Error/state refs: ST-07, ST-08, ST-02
- Acceptance: Failed login keeps email and shows actionable error; Register routes to P1-03.

### P1-03 Register - Register account
- Phase/cluster: Phase 1 / Auth / first run
- Impact: affects account security and access to private owner features.
- Trigger: User taps Đăng ký ngay from Login.
- Permission: Unauthenticated user; terms/privacy consent required.
- Flow: Enter account fields -> Accept terms/privacy -> Tap Tao tai khoan -> Continue to OTP
- Error/state refs: ST-09, ST-10, ST-02
- Acceptance: Duplicate email, weak password, and mismatch are field-level errors.

### P1-04 OTP Verification - Verify OTP
- Phase/cluster: Phase 1 / Auth / first run
- Impact: affects account security and access to private owner features.
- Trigger: OTP was sent after Register or security request.
- Permission: Pending-auth user only; expired OTP cannot activate account.
- Flow: Enter OTP -> Tap Xác minh -> Activate account or show OTP error
- Error/state refs: ST-17, ST-02
- Acceptance: OTP supports invalid and expired states; resend timer is visible.

### P1-07 Home Screen - Home dashboard
- Phase/cluster: Phase 1 / Home / Pet / Profile
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User opens app after auth or taps Home bottom nav.
- Permission: Authenticated user; location prompt may appear but manual fallback must exist.
- Flow: Load Home summary -> Tap pet card to Pet List -> Tap Profile to Profile Screen -> Use nav tabs
- Error/state refs: ST-01, ST-02, ST-03, ST-04, ST-15
- Acceptance: Bottom nav remains Home/Vet/Health/Rescue/Profile; cards route to real screens.

### P1-05 Pet List - Pet list
- Phase/cluster: Phase 1 / Home / Pet / Profile
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps My pets/pet card from Home.
- Permission: Authenticated owner can view owned pets only.
- Flow: Show owned pets -> Tap a pet to edit -> Tap Thêm thú cưng to Pet Form
- Error/state refs: ST-03, ST-04, ST-02
- Acceptance: Owned pets only are visible; add pet is reachable.

### P1-06 Pet Form - Create/edit pet profile
- Phase/cluster: Phase 1 / Home / Pet / Profile
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Thêm thú cưng or edits an existing pet.
- Permission: Authenticated owner can create/update owned pet only.
- Flow: Enter required pet fields -> Optionally add media/medical details -> Tap Lưu hồ sơ
- Error/state refs: ST-11, ST-12, ST-16
- Acceptance: Required fields are marked; input is preserved on save failure.

### P1-16 Profile Screen - Profile screen
- Phase/cluster: Phase 1 / Home / Pet / Profile
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Profile bottom nav or avatar.
- Permission: Authenticated account owner only.
- Flow: Open Profile -> Tap pet/settings rows -> Open Profile Controls/Privacy -> Return to source tab
- Error/state refs: ST-11, ST-12, ST-24
- Acceptance: Sensitive actions are not one-tap destructive; privacy settings are discoverable.

### P1-08 Vet Finder Map - Vet finder map
- Phase/cluster: Phase 1 / Vet
- Impact: affects clinic discovery, location fallback, and emergency care access.
- Trigger: User taps Vet tab or location CTA from Home.
- Permission: Authenticated user; location may be allowed, denied, or manual.
- Flow: Open Vet Finder -> Grant/manual choose location -> Tap List or Info -> Route to Vet List/Detail
- Error/state refs: ST-06, ST-15, ST-23, ST-02
- Acceptance: List fallback exists if map fails; filters do not hide all results without empty state.

### P1-09 Vet List - Vet list
- Phase/cluster: Phase 1 / Vet
- Impact: affects clinic discovery, location fallback, and emergency care access.
- Trigger: User taps List from Vet Finder Map or changes vet filters.
- Permission: Authenticated user; location can be approximate/manual.
- Flow: Load clinic list -> Apply filters -> Tap clinic card to Vet Detail -> Return to map
- Error/state refs: ST-06, ST-15, ST-02
- Acceptance: Results show rating, address, distance, services, open status; filter reset is available.

### P1-10 Vet Detail - Clinic detail
- Phase/cluster: Phase 1 / Vet
- Impact: affects clinic discovery, location fallback, and emergency care access.
- Trigger: User taps clinic card or Info.
- Permission: Authenticated user; external call/maps handoff requires OS support.
- Flow: Open clinic detail -> Review services/address -> Tap Call/Directions -> Tap Review
- Error/state refs: ST-23, ST-02
- Acceptance: Call and directions are visually distinct; Review routes to P1-11.

### P1-11 Write Review - Write clinic review
- Phase/cluster: Phase 1 / Vet
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Review from Vet Detail.
- Permission: Authenticated user; review is public after submission.
- Flow: Select rating/reason -> Write review -> Optionally upload image -> Submit review
- Error/state refs: ST-12, ST-16
- Acceptance: Public warning is visible; review requires minimum text and valid rating.

### P1-12 Health Timeline - Health timeline
- Phase/cluster: Phase 1 / Health
- Impact: affects pet care continuity, reminders, and vet preparation.
- Trigger: User taps Health tab or pet health reminder.
- Permission: Authenticated owner can see owned pet health data only.
- Flow: Open Health Timeline -> Review events -> Tap Add event -> Tap Reminder Calendar
- Error/state refs: ST-03, ST-04, ST-02
- Acceptance: Events show type/date/status; add event and reminder entry are visible.

### P1-13 Add Health Event - Add health event
- Phase/cluster: Phase 1 / Health
- Impact: affects pet care continuity, reminders, and vet preparation.
- Trigger: User taps Add event from Health Timeline.
- Permission: Authenticated owner can create events for owned pets only.
- Flow: Choose pet/event type -> Enter date/time/notes -> Enable reminder -> Tap Lưu sự kiện
- Error/state refs: ST-11, ST-12, ST-15
- Acceptance: Saved event appears in timeline/calendar; draft is preserved on failure.

### P1-14 Reminder Calendar - Reminder calendar
- Phase/cluster: Phase 1 / Health
- Impact: affects pet care continuity, reminders, and vet preparation.
- Trigger: User taps Reminder from Health Timeline or notification.
- Permission: Authenticated owner; notification permission may be disabled.
- Flow: Open calendar -> Review reminders -> Tap reminder/notification -> Add/update reminder
- Error/state refs: ST-11, ST-12, ST-24
- Acceptance: Overdue items are visually distinct; Notification Preferences reachable.

### P1-15 Notification Center - Notification center
- Phase/cluster: Phase 1 / Health
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps notification bell or opens a notification deep link.
- Permission: Authenticated user; notification copy must not leak private details.
- Flow: Open notifications -> Tap item to route -> Mark all as read -> Open settings
- Error/state refs: ST-24, ST-02
- Acceptance: Each notification routes to a real screen; empty state has settings/profile CTAs.

### P2-01 Rescue Home - Rescue home
- Phase/cluster: Phase 2 / Rescue Main
- Impact: directly affects rescue coordination, public case visibility, map/list status, and owner trust.
- Trigger: User taps Rescue bottom nav, opens rescue deep link, or returns from case detail.
- Permission: Authenticated user; public cards use approximate area only.
- Flow: Open Rescue Home -> Load nearby cases -> Tap Báo mất -> Tap case card/map preview
- Error/state refs: ST-03, ST-05, ST-15, ST-01, ST-02
- Acceptance: No separate visible sighting-report primary CTA; list is prominent; statuses are Chưa thấy/Đã thấy only.

### P2-02 Create Lost Alert - Create lost alert step 1
- Phase/cluster: Phase 2 / Rescue Main
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Báo mất from Rescue Home.
- Permission: Authenticated case owner; lost area is map pin based, not free text.
- Flow: Add media if available -> Enter pet identity -> Pin lost area on map -> Enter lost time -> Tap Tiếp tục
- Error/state refs: ST-13, ST-15, ST-16
- Acceptance: Khu vực mất uses map pin; time format is hh:mm dd/mm/yyyy; fixed CTA does not hide content.

### P2-03 Lost Info Form - Lost alert detail step 2
- Phase/cluster: Phase 2 / Rescue Main
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Tiếp tục from Create Lost Alert.
- Permission: Authenticated case owner only.
- Flow: Enter identity traits -> Choose temperament/contact privacy -> Review preview -> Tap Đăng tin tìm
- Error/state refs: ST-13, ST-15, ST-16
- Acceptance: Published case defaults to Chưa thấy; public preview uses approximate area.

### P2-04 Case Detail - Lost case detail
- Phase/cluster: Phase 2 / Rescue Main / Actions
- Impact: directly affects rescue coordination, public case visibility, map/list status, and owner trust.
- Trigger: User taps case card, map marker, notification, or publish success destination.
- Permission: Public viewers can read/comment; only owner sees official status action.
- Flow: Open detail -> Review safe pet/location details -> Tap Bình luận -> Owner taps Đánh dấu Đã thấy
- Error/state refs: ST-02, ST-18, ST-22
- Acceptance: P2-02/P2-03 fields are represented; owner-only action hidden from viewers.

### P2-05 Rescue Map - Rescue map
- Phase/cluster: Phase 2 / Rescue Actions
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Rescue map preview, case location, or map route.
- Permission: Authenticated user; public map uses approximate locations only.
- Flow: Open map -> Apply filters -> Tap marker or case card -> Route to Case Detail
- Error/state refs: ST-05, ST-15, ST-23, ST-02
- Acceptance: Markers and list cards route to Case Detail; filter state is visible.

### P2-06 Case Comment - Case comment composer
- Phase/cluster: Phase 2 / Rescue Actions
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Bình luận from Case Detail.
- Permission: Authenticated commenter; no public exact address/phone in comments.
- Flow: Review comments -> Enter text -> Attach image/video if needed -> Send or open thread
- Error/state refs: ST-18, ST-16, ST-02
- Acceptance: No Vi tri button; text/photo/video supported; draft is preserved on failure.

### P2-07 Case Status Update - Owner status update
- Phase/cluster: Phase 2 / Rescue Actions
- Impact: directly affects rescue coordination, public case visibility, map/list status, and owner trust.
- Trigger: Owner taps owner status action from Case Detail.
- Permission: Only case owner can view and submit status update.
- Flow: Open status update -> Read consequences -> Confirm pet is safe -> Tap Lưu trạng thái
- Error/state refs: ST-22, ST-12, ST-02
- Acceptance: Only owner sees this screen/action; success changes status to Đã thấy across list/map/detail.

### P2-08 Case Discussion - Case discussion thread
- Phase/cluster: Phase 2 / Rescue Actions
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User taps Thread/reply from Case Comment.
- Permission: Authenticated participant/community viewer; closed cases are read-only for new clues.
- Flow: Open discussion -> Read owner/community messages -> Reply with text/media -> Return to comment/detail
- Error/state refs: ST-18, ST-16, ST-02
- Acceptance: Evidence items are visible but privacy-safe; replies are tied to the case.

### P2-09 Adoption Swipe Deck - Adoption swipe discovery
- Phase/cluster: Phase 2 / Adoption Tinder Flow
- Impact: affects adoption funnel clarity, shelter trust, applicant privacy, and chat handoff.
- Trigger: User opens adoption card/entry from Home or relevant flow.
- Permission: Authenticated adopter; listing must be open and visible.
- Flow: Load first pet -> Swipe left to next pet -> Swipe right/heart to Adoption Profile -> Tap info
- Error/state refs: ST-03, ST-20, ST-02
- Acceptance: Swipe left does not create application; swipe right routes to profile/request.

### P2-10 Adoption Profile - Adoption pet profile
- Phase/cluster: Phase 2 / Adoption Tinder Flow
- Impact: affects adoption funnel clarity, shelter trust, applicant privacy, and chat handoff.
- Trigger: User swipes right/taps heart/info on Adoption Swipe Deck.
- Permission: Authenticated adopter; request disabled for unavailable listing or listing owner/shelter.
- Flow: Open profile -> Review health/verification/process -> Tap Gửi yêu cầu nhận nuôi
- Error/state refs: ST-02, ST-20
- Acceptance: Verified badge appears only from trusted source flag; request CTA respects availability.

### P2-11 Adoption Request Form - Adoption request
- Phase/cluster: Phase 2 / Adoption Tinder Flow
- Impact: affects adoption funnel clarity, shelter trust, applicant privacy, and chat handoff.
- Trigger: User taps Gửi yêu cầu nhận nuôi from Adoption Profile.
- Permission: Authenticated adopter only; listing owner/shelter cannot apply to own listing.
- Flow: Select housing type -> Enter experience/caregiver/time -> Confirm commitment -> Submit request
- Error/state refs: ST-14, ST-19
- Acceptance: Required fields/commitment required; draft survives failure; success exposes chat/track options.

### P2-12 Shelter Chat - Shelter chat
- Phase/cluster: Phase 2 / Adoption Tinder Flow
- Impact: affects adoption funnel clarity, shelter trust, applicant privacy, and chat handoff.
- Trigger: Adoption request submitted or user opens chat from request status.
- Permission: Only chat participants can view/send: adopter and shelter/rescue center.
- Flow: Open thread -> Read status/messages -> Send text/quick reply -> Schedule/ask follow-up
- Error/state refs: ST-21, ST-02
- Acceptance: Warning against private payment/address is visible; failed message can retry.

### P2-13 Health Hub - Health hub
- Phase/cluster: Phase 2 / Support
- Impact: affects pet care continuity, reminders, and vet preparation.
- Trigger: User opens Health support card or Health flow screen.
- Permission: Authenticated owner can see owned pet health data only.
- Flow: Open Health Hub -> Tap tools/reminders -> Open notification prefs -> Tap emergency vet help
- Error/state refs: ST-03, ST-04, ST-23, ST-02
- Acceptance: Health and Vet responsibilities are traceable; emergency help is not hidden.

### P2-14 Notification Preferences - Notification preferences
- Phase/cluster: Phase 2 / Support
- Impact: affects the user's ability to navigate the PawMate app without IA drift.
- Trigger: User opens settings from Health Hub, Notification Center, or Profile Controls.
- Permission: Authenticated account owner only; OS permission may be disabled.
- Flow: Open preferences -> Toggle categories -> Set quiet hours -> Tap Lưu thay đổi
- Error/state refs: ST-11, ST-12
- Acceptance: Toggles persist after save; categories match visible UI.

### P2-15 Privacy Defaults - Privacy defaults
- Phase/cluster: Phase 2 / Support
- Impact: affects account safety, rescue privacy defaults, and cross-feature personal data exposure.
- Trigger: User taps privacy settings from Profile Controls.
- Permission: Authenticated account owner only.
- Flow: Open privacy defaults -> Toggle privacy options -> Preview rescue visibility -> Save changes
- Error/state refs: ST-11, ST-12
- Acceptance: Exact address hidden by default; EXIF GPS removal and consent-based phone visibility are explicit.

### P2-16 Profile Controls - Profile controls
- Phase/cluster: Phase 2 / Support
- Impact: affects account safety, rescue privacy defaults, and cross-feature personal data exposure.
- Trigger: User opens account settings/profile controls.
- Permission: Authenticated account owner only.
- Flow: Open Profile Controls -> Tap notification/privacy rows -> Review account controls -> Return to Profile
- Error/state refs: ST-11, ST-12, ST-24
- Acceptance: Privacy row routes to P2-15; delete account is clearly destructive and not accidental.

## 6. State Coverage Summary
- ST-01 Offline Full Screen: Trigger=Mất kết nối toàn app; Impact=Shell app + all major tabs; Behavior=Show offline message; CTA Thử lại and Xem dữ liệu đã lưu
- ST-02 Network Error Retry: Trigger=Data request fails or times out; Impact=All list/detail screens; Behavior=Show retry card/screen; CTA Thử lại
- ST-03 Loading Skeleton: Trigger=Initial data load in progress; Impact=Home/list screens; Behavior=Show skeleton; prevent layout shift
- ST-04 Empty First Pet: Trigger=User has no pet profile; Impact=Home, Pet List, Health, Rescue form; Behavior=CTA Thêm hồ sơ thú cưng
- ST-05 Empty Nearby Rescue: Trigger=No nearby rescue cases; Impact=Rescue Home, Rescue Map; Behavior=Radius controls, Báo mất, Mở rộng bán kính
- ST-06 Vet Search No Results: Trigger=Vet filters/location return no clinics; Impact=Vet Map/List; Behavior=CTA Xóa bộ lọc, Chọn vị trí khác
- ST-07 Login Success: Trigger=Login succeeds; Impact=Auth; Behavior=Show success and route into app
- ST-08 Login Failure: Trigger=Wrong credentials; Impact=Login; Behavior=Inline error, Thử lại, Quên mật khẩu
- ST-09 Register Success: Trigger=Account created and OTP sent; Impact=Register/OTP; Behavior=CTA Nhập mã xác minh, resend timer
- ST-10 Register Failure: Trigger=Email duplicate or weak password; Impact=Register; Behavior=Field-level errors; keep input
- ST-11 Save Update Success: Trigger=Settings/profile save succeeds; Impact=Profile, pet, settings; Behavior=Show Đã lưu thay đổi and Xong
- ST-12 Save Update Failure: Trigger=Settings/profile save fails; Impact=Profile, privacy, notification, pet form; Behavior=Retry or cancel changes; keep draft
- ST-13 Lost Alert Submit Failure: Trigger=Lost alert submit/upload fails; Impact=Create Lost Alert, Lost Info Form; Behavior=Keep draft; Đăng lại or Lưu nháp
- ST-14 Adoption Request Submitted: Trigger=Adoption request submit succeeds; Impact=Adoption Request; Behavior=CTA Mở trò chuyện, Xem đơn của tôi
- ST-15 Location Permission Needed: Trigger=Location permission missing; Impact=Vet, Rescue nearby, Map picker; Behavior=CTA Bật quyền vị trí or Chọn vị trí thủ công
- ST-16 Media Upload Failure: Trigger=Photo/video upload fails; Impact=Lost alert, comments, discussion; Behavior=CTA Tải lại ảnh/video or Xóa media
- ST-17 OTP Expired: Trigger=OTP timer expires; Impact=OTP Verification; Behavior=CTA Gửi lại mã, Đổi địa chỉ email
- ST-18 Comment Send Failure: Trigger=Comment/media send fails; Impact=Case Comment, Discussion; Behavior=Keep draft; Gửi lại or Lưu nháp
- ST-19 Adoption Request Failure: Trigger=Adoption request submit/API fails; Impact=Adoption Request; Behavior=Keep local draft; Gửi lại yêu cầu or Lưu nháp
- ST-20 Empty My Adoption Requests: Trigger=No adoption request history; Impact=Adoption history/discovery; Behavior=CTA Khám phá bé cần nhận nuôi, Xem hồ sơ đã thích
- ST-21 Chat Send Failure: Trigger=Chat message fails; Impact=Shelter Chat; Behavior=Keep message; Gửi lại tin nhắn or Để sau
- ST-22 Status Update Success: Trigger=Owner marks case as found; Impact=Case Status Update; Behavior=Show Đã thấy success; Về bài đăng or Xem danh sách
- ST-23 Map Service Unavailable: Trigger=Map/network/location provider unavailable; Impact=Vet Map, Rescue Map; Behavior=Tải lại bản đồ, Xem dạng danh sách
- ST-24 Empty Notifications: Trigger=No notifications; Impact=Notification Center; Behavior=Quản lý thông báo, Về trang cá nhân

## 7. Generated Artifacts
- Workbook: `docs\product\PawMate_SRS_v0_19_DesignAligned_27-05-2026.xlsx`
- Ready pack: `docs\product\pawmate_srs_v019_design_aligned_ready_pack.md`