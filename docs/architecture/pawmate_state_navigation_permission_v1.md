# PawMate Navigation, State, Permission And Traceability Contract v1

Ngày khóa: 2026-07-13<br>
Gate: **G1 - Contract locked**<br>
Trạng thái: **LOCKED_FOR_IMPLEMENTATION**

## 1. Phạm vi và nguồn

- SRS Phase 1/2 v1.0 là source of truth cho 32 màn, Flow_Map, State_Coverage và 50 Impact ID.
- API/data contract Day 7 là source of truth cho endpoint, DTO, auth và error behavior Phase 2/Vet.
- Router/providers hiện tại chỉ là implementation baseline; mọi drift đều được ghi rõ, không được dùng để thay đổi SRS ngầm.
- Artifact machine-readable: `docs/architecture/pawmate_state_navigation_permission_v1.json`.
- Traceability: `docs/qa/pawmate_traceability_matrix_v1.csv` và `docs/qa/pawmate_screen_state_traceability_v1.csv`.

## 2. Quyết định navigation

1. App shell giữ đúng năm tab: `Home / Vet / Health / Rescue / Profile`.
2. Route root: `/pets /vets/map /health /rescue /profile`.
3. `/community` không có screen trong SRS và không thuộc app shell. Route hiện tại được **deprecate**, Day 10 chuyển thành redirect compatibility về `/pets`; không tạo Community screen mới.
4. Adoption là subflow từ Home, không thêm tab mới. P2-09 dùng app shell với Home active theo SRS/design hiện tại.
5. Top-level dùng `go`; detail/form/task dùng `push/pop` để giữ filter, scroll và draft. Write chỉ thay route sau server success.
6. Router hiện chưa có central auth guard. Đây là drift đã biết: shared guard ở Day 10; owner/participant checks ở build day của feature. Backend luôn là authority cuối cùng.

## 3. Screen/route contract

| Screen | Tên | Canonical route | Nav | Route access | Current route status | Closure |
|---|---|---|---|---|---|---|
| P1-01 | Onboarding | `/onboarding` | hidden | guest | CURRENT_MATCH | Day 13 |
| P1-02 | Login | `/auth/login` | hidden | guest | CURRENT_MATCH | Day 13 |
| P1-03 | Register | `/auth/register` | hidden | guest | CURRENT_MATCH | Day 14 |
| P1-04 | OTP Verification | `/auth/otp` | hidden | guest | CURRENT_MATCH | Day 14 |
| P1-05 | Pet List | `/pets/list` | visible-secondary / Home | authenticated | CURRENT_MATCH | Day 18 |
| P1-06 | Pet Form | `/pets/create` | hidden | authenticated | CURRENT_MATCH_CREATE_ONLY | Day 18 |
| P1-07 | Home Screen | `/pets` | visible-root / Home | authenticated | CURRENT_MATCH | Day 19 |
| P1-08 | Vet Finder Map | `/vets/map` | visible-root / Vet | public | CURRENT_MATCH_NAV_ACTIVE_DRIFT | Day 23 |
| P1-09 | Vet List | `/vets/list` | visible-secondary / Vet | public | CURRENT_MATCH | Day 23 |
| P1-10 | Vet Detail | `/vets/:vetId` | hidden | public | CURRENT_PARAM_ALIAS_ID | Day 24 |
| P1-11 | Write Review | `/vets/:vetId/reviews/new` | hidden | authenticated | PLANNED_MISSING_EXPLICIT_ROUTE | Day 24 |
| P1-12 | Health Timeline | `/health` | visible-root / Health | authenticated | CURRENT_MATCH | Day 27 |
| P1-13 | Add Health Event | `/health/events/new` | hidden | authenticated | CURRENT_MATCH | Day 27 |
| P1-14 | Reminder Calendar | `/health/reminders` | hidden | authenticated | CURRENT_MATCH_NAV_VISIBILITY_DRIFT | Day 28 |
| P1-15 | Notification Center | `/notifications` | hidden | authenticated | CURRENT_MATCH_NAV_VISIBILITY_DRIFT | Day 28 |
| P1-16 | Profile | `/profile` | visible-root / Profile | authenticated | CURRENT_MATCH | Day 19 |
| P2-01 | Rescue Home | `/rescue` | visible-root / Rescue | authenticated | CURRENT_SPIKE_REPLACE | Day 39 |
| P2-02 | Create Lost Alert | `/rescue/drafts/new` | hidden | authenticated | PLANNED_MISSING | Day 40 |
| P2-03 | Lost Info Form | `/rescue/drafts/:draftId/details` | hidden | owner | PLANNED_MISSING | Day 40 |
| P2-04 | Case Detail | `/rescue/cases/:caseId` | hidden | public | PLANNED_MISSING | Day 41 |
| P2-05 | Rescue Map | `/rescue/map` | hidden | authenticated | PLANNED_MISSING | Day 44 |
| P2-06 | Case Comment | `/rescue/cases/:caseId/comment` | hidden | authenticated | PLANNED_MISSING | Day 45 |
| P2-07 | Case Status Update | `/rescue/cases/:caseId/status` | hidden | owner | PLANNED_MISSING | Day 46 |
| P2-08 | Case Discussion | `/rescue/cases/:caseId/discussion` | visible-secondary / Rescue | authenticated | PLANNED_MISSING | Day 46 |
| P2-09 | Adoption Swipe Deck | `/adoption` | visible-secondary / Home | authenticated | PLANNED_MISSING | Day 54 |
| P2-10 | Adoption Profile | `/adoption/listings/:listingId` | hidden | authenticated | PLANNED_MISSING | Day 54 |
| P2-11 | Adoption Request Form | `/adoption/listings/:listingId/request` | hidden | adopter | PLANNED_MISSING | Day 55 |
| P2-12 | Shelter Chat | `/adoption/chat/:threadId` | hidden | participant | PLANNED_MISSING | Day 55 |
| P2-13 | Health Hub | `/health/knowledge` | visible-secondary / Health | authenticated | LIVE_DAY60 | Day 60 |
| P2-14 | Notification Preferences | `/profile/notifications` | hidden | owner | LIVE_DAY60 | Day 60 |
| P2-15 | Privacy Defaults | `/profile/privacy` | hidden | owner | PLANNED_MISSING | Day 61 |
| P2-16 | Profile Controls | `/profile/controls` | visible-secondary / Profile | authenticated | PLANNED_MISSING | Day 61 |

## 4. State ownership, lifetime và persistence

| State ID | State | Owner | Lifetime | Persistence | Invalidation | Current | Closure |
|---|---|---|---|---|---|---|---|
| S-ONBOARDING-DRAFT | Onboarding pet draft | onboarding feature | until auth plus first-pet handoff or explicit reset | SharedPreferences; no password/token | clear after successful handoff or reset | CURRENT_PARTIAL | Day 13 |
| S-REGISTRATION-DRAFT | Registration draft | auth feature | register to OTP flow | memory only; email/phone may pass by route; password never persisted | clear on verified account, cancel, logout or account switch | CURRENT_SCREEN_LOCAL | Day 14 |
| S-PENDING-OTP | Pending OTP challenge | auth feature plus backend | challenge expiry window | backend authoritative; client keeps challenge/contact metadata only | replace on resend; clear on success/expiry/cancel | CURRENT_PARTIAL | Day 14 |
| S-AUTH-SESSION | Authenticated session | auth data layer | account session | FlutterSecureStorage | clear on logout/refresh failure/account switch | CURRENT | Day 13 |
| S-CURRENT-USER | Current user | auth/session provider | account session | derived from S-AUTH-SESSION and server profile | invalidate on session change/profile update | CURRENT_EMBEDDED | Day 13 |
| S-VERIFIED-CONTACT | Verified contact | auth backend | account lifetime | server authoritative | refresh on verification/profile change | CURRENT_BACKEND | Day 14 |
| S-PET-LIST | Owned pet list | pet providers | account session cache | server authoritative plus in-memory fallback | pet create/update/delete and auth change | CURRENT | Day 17 |
| S-SELECTED-PET | Selected pet | shared pet selection provider | account session; survives tab changes | local user-scoped preference after Day 17 | pet delete, account switch, list replacement | MISSING_SHARED_OWNER | Day 17 |
| S-PET-FORM-DRAFT | Pet form draft | pet form notifier | form flow until save/discard | user-scoped local draft; media remains private | clear on successful save or explicit discard | CURRENT_SCREEN_LOCAL | Day 18 |
| S-VET-SEARCH | Vet query/filter/location | vet search provider | Vet tab session; survives map/list/detail round trip | memory; location permission and query are not server profile data | explicit clear filter, location change or app session end | CURRENT_SPLIT_AND_AUTODISPOSE | Day 22 |
| S-SELECTED-CLINIC | Selected clinic | Vet route state | map/list/detail navigation stack | route vetId plus optional cached summary | new selection or stack disposal | CURRENT_ROUTE_PARAM_ONLY | Day 22 |
| S-EXTERNAL-INTENT | External phone/map intent | Vet action adapter | single action | no durable log required for v1 | on completion/failure | CURRENT_NO_SHARED_STATE | Day 24 |
| S-REVIEW-DRAFT | Vet review draft | review form notifier | review form until submit/discard | memory plus private media staging | clear on success/discard | CURRENT_EMBEDDED_LOCAL | Day 24 |
| S-HEALTH-FILTER | Health timeline filter | health feature | Health tab session | memory | pet change, explicit clear or session end | CURRENT_SCREEN_LOCAL | Day 27 |
| S-HEALTH-EVENT-DRAFT | Health event draft | health event form | form until submit/discard | memory; retain while retrying | clear on success/discard/account switch | CURRENT_SCREEN_LOCAL | Day 27 |
| S-HEALTH-EVENT-LIST | Health event list | health record provider | account/pet scoped cache | server authoritative | health event mutation, pet change or auth change | CURRENT | Day 27 |
| S-NEXT-REMINDER | Next reminder summary | reminder providers | account/pet scoped cache | derived from server reminders | reminder/health event mutation, selected pet or auth change | CURRENT | Day 28 |
| S-NOTIFICATION-LIST | Notification list | notification provider | account session cache | server authoritative | mark read/read all/new event/auth change | CURRENT | Day 28 |
| S-NOTIFICATION-UNREAD | Unread notification count | notification provider | account session | server authoritative/derived | notification receive/read/auth change | CURRENT_PARTIAL | Day 28 |
| S-NOTIFICATION-TARGET | Selected notification target | notification route registry | single navigation action | route target type/id only | after navigation or invalid target | CURRENT_PARTIAL | Day 28 |
| S-ACCOUNT-PROFILE | Account profile | profile provider | account session cache | server/session derived | profile update or auth change | CURRENT_PARTIAL | Day 19 |
| S-RESCUE-FILTER | Rescue status/species/time/location filter | rescue feature provider | Rescue tab session; survives map/detail round trip | memory; optional user preference for radius | explicit reset, location change or session end | MISSING_PLANNED | Day 39 |
| S-LOST-CASE-DRAFT | Lost case draft | rescue draft notifier plus backend draft | until publish/discard | server draft after creation plus encrypted/user-scoped local recovery metadata | clear on publish/discard/account switch | MISSING_PLANNED | Day 40 |
| S-RESCUE-CASE-LIST | Rescue list/map cache | rescue query providers | query cache | server authoritative sanitized DTOs | publish/status/comment affecting count, filter/location change | MISSING_PLANNED | Day 39 |
| S-SELECTED-LOST-CASE | Selected lost case | rescue route state | detail/comment/status/discussion stack | route caseId plus cached sanitized summary | new selection, deletion or stack disposal | MISSING_PLANNED | Day 41 |
| S-COMMENT-DRAFT | Case comment draft | rescue comment form | comment flow until submit/discard | memory plus private media staging | clear on success/discard | MISSING_PLANNED | Day 45 |
| S-CASE-COMMENTS | Case comments and count | rescue discussion providers | case scoped cache | server authoritative | comment create/moderation/case close | MISSING_PLANNED | Day 45 |
| S-CASE-THREAD | Case discussion thread | rescue discussion provider | case scoped live session/cache | server authoritative | new comment, moderation, status close or auth change | MISSING_PLANNED | Day 46 |
| S-ADOPTION-FILTER | Adoption location/filter | adoption deck provider | Adoption flow session | memory; optional user preference | explicit reset or session end | MISSING_PLANNED | Day 54 |
| S-ADOPTION-SEEN | Seen/skipped adoption listings | adoption decision provider plus backend | account lifetime | server authoritative | decision create/account change | MISSING_PLANNED | Day 54 |
| S-SELECTED-ADOPTION | Selected adoption listing | adoption route state | deck/profile/request stack | route listingId plus cached summary | new selection/listing close/stack disposal | MISSING_PLANNED | Day 54 |
| S-ADOPTION-REQUEST-DRAFT | Adoption request draft | adoption request notifier | request form until submit/discard | encrypted user-scoped local draft | clear on success/discard/account switch | MISSING_PLANNED | Day 55 |
| S-ADOPTION-REQUEST | Adoption request status | adoption request provider | account/request lifetime | server authoritative | submit/status change/account switch | MISSING_PLANNED | Day 50 |
| S-ADOPTION-CHAT | Shelter chat messages/unread | chat provider | participant/thread scoped live session/cache | server authoritative | message create/read/request close/auth change | MISSING_PLANNED | Day 51 |
| S-HEALTH-CONTENT-FILTER | Health Hub content filter | Health Hub provider | Health Hub session | memory; v1 editorial content is bundled/static | pet/filter change or session end | LIVE_DAY60 | Day 60 |
| S-NOTIFICATION-PREFERENCES | Notification preferences | profile preferences provider | account lifetime | server authoritative | save/auth change/OS permission change | LIVE_DAY60 | Day 60 |
| S-PRIVACY-DEFAULTS | Privacy defaults | profile privacy provider | account lifetime | server authoritative | save/auth change | MISSING_PLANNED | Day 59 |
| S-PROFILE-CONTROLS | Profile controls summary | profile controls provider | account session cache | derived from profile/preferences/role | preference/privacy/profile/role/auth change | MISSING_PLANNED | Day 61 |

### Draft rules bắt buộc

- Password và OTP digits không được persist.
- Draft pet/rescue/adoption/comment/review giữ dữ liệu khi validation, network hoặc media upload lỗi.
- Lost case draft không public trước `publish`; exact location, số nhà và phone không được đưa vào public DTO.
- Draft phải clear khi submit thành công, explicit discard hoặc account switch; back thông thường không tự clear.
- Selected pet, filter và parent scroll context phải tồn tại khi đi detail rồi back.

## 5. Permission policies

| Policy | Allow | Deny | Rule |
|---|---|---|---|
| POLICY_GUEST_FLOW | guest | - | Chỉ onboarding/auth/OTP; không đọc dữ liệu account. |
| POLICY_PUBLIC_READ | guest, authenticated, owner, adopter, participant | - | Chỉ DTO public; Rescue phải ẩn exact location, số nhà và phone. |
| POLICY_AUTHENTICATED | authenticated, owner, adopter, participant | guest | Thiếu session redirect Login với returnTo; backend vẫn là nguồn quyết định 401. |
| POLICY_ACCOUNT_OWNER | owner | guest, authenticated | Dữ liệu pet/health/reminder/profile/preferences scoped theo session userId. |
| POLICY_RESOURCE_OWNER | owner | guest, authenticated, adopter, participant | Backend so ownerId; UI chỉ hiển thị owner action sau khi capability được xác nhận. |
| POLICY_ADOPTER | adopter | guest | Listing mở, không phải listing của chính user và không có pending request trùng. |
| POLICY_CHAT_PARTICIPANT | participant | guest, authenticated | Backend xác minh thread participant ở mọi read/write. |
| POLICY_EXTERNAL_CAPABILITY | guest, authenticated, owner | - | Chỉ enable khi phone/coordinates/service khả dụng; quay lại không làm mất state. |
| POLICY_NOTIFICATION_TARGET | owner | guest | Owner notification chưa đủ; target route phải kiểm tra lại permission của resource. |
| POLICY_OS_PERMISSION | authenticated, owner | guest | App preference không thay thế quyền OS; luôn có fallback khi OS từ chối. |

### Enforcement order

1. Router kiểm tra session/returnTo cho route authenticated.
2. UI fetch capability để ẩn/hiện action, nhưng không coi việc ẩn CTA là security control.
3. Backend kiểm tra owner/participant/adopter ở mọi write và trả envelope 401/403 theo API contract.
4. Notification deep link phải kiểm tra lại permission target trước khi hiển thị dữ liệu.

## 6. Invalidation events

| Event | Trigger | State/cache phải invalidate |
|---|---|---|
| EVT-AUTH-SESSION-CHANGED | login/logout/refresh failure/account switch | S-CURRENT-USER, S-PET-LIST, S-SELECTED-PET, S-HEALTH-EVENT-LIST, S-NEXT-REMINDER, S-NOTIFICATION-LIST, S-NOTIFICATION-UNREAD, S-ACCOUNT-PROFILE, S-RESCUE-FILTER, S-ADOPTION-FILTER, S-PROFILE-CONTROLS |
| EVT-PET-MUTATED | pet create/update/delete | S-PET-LIST, S-SELECTED-PET, S-HEALTH-EVENT-LIST, S-NEXT-REMINDER, S-ACCOUNT-PROFILE |
| EVT-HEALTH-EVENT-MUTATED | health event create/update/delete | S-HEALTH-EVENT-LIST, S-NEXT-REMINDER, S-NOTIFICATION-LIST |
| EVT-NOTIFICATION-READ | mark read/read all | S-NOTIFICATION-LIST, S-NOTIFICATION-UNREAD |
| EVT-RESCUE-CASE-PUBLISHED | publish lost-case draft | S-LOST-CASE-DRAFT, S-RESCUE-CASE-LIST, S-SELECTED-LOST-CASE, S-NOTIFICATION-LIST |
| EVT-RESCUE-STATUS-CHANGED | owner changes Chưa thấy to Đã thấy | S-RESCUE-CASE-LIST, S-SELECTED-LOST-CASE, S-CASE-COMMENTS, S-CASE-THREAD, S-NOTIFICATION-LIST |
| EVT-RESCUE-COMMENT-CREATED | comment/media submit | S-CASE-COMMENTS, S-CASE-THREAD, S-SELECTED-LOST-CASE, S-NOTIFICATION-LIST, S-NOTIFICATION-UNREAD |
| EVT-ADOPTION-DECISION-CREATED | swipe left/right | S-ADOPTION-SEEN, S-ADOPTION-FILTER, S-SELECTED-ADOPTION |
| EVT-ADOPTION-REQUEST-CREATED | request submit | S-ADOPTION-REQUEST-DRAFT, S-ADOPTION-REQUEST, S-ADOPTION-CHAT, S-NOTIFICATION-LIST |
| EVT-CHAT-MESSAGE-CREATED | participant sends message | S-ADOPTION-CHAT, S-NOTIFICATION-LIST, S-NOTIFICATION-UNREAD |
| EVT-NOTIFICATION-PREFERENCES-UPDATED | preferences save or OS permission change | S-NOTIFICATION-PREFERENCES, S-PROFILE-CONTROLS, S-NOTIFICATION-LIST |
| EVT-PRIVACY-DEFAULTS-UPDATED | privacy save | S-PRIVACY-DEFAULTS, S-PROFILE-CONTROLS, S-LOST-CASE-DRAFT, S-COMMENT-DRAFT, S-ADOPTION-CHAT |

## 7. Drift hiện tại và migration order

- Bottom nav hiện đưa Vet tới `/vets/list`; contract khóa Vet root là `/vets/map`. Sửa ở Day 10 và giữ List là view phụ.
- `/community` hiện render PlaceholderScreen; đổi thành compatibility redirect ở Day 10, không thêm tab/screen.
- GoRouter chưa có central auth/returnTo guard; khóa contract ở Day 8, implement nền ở Day 10, verify theo feature days.
- `P1-10` đang dùng path-param name `:id`; chuẩn hóa code sang `:vetId` mà không đổi URL shape.
- P1-11 đang embedded trong Vet Detail; Day 24 tạo explicit screen/route theo SRS.
- P1-14/P1-15 hiện gắn bottom nav dù SRS screen spec không có; sửa theo screen catalog trong Day 10/28.
- P2-01 chỉ là spike; P2-02..P2-16 chưa có production route/provider. Không được gọi là implemented trước owning days.
- Shared `selected_pet` và Vet filter hiện bị phân tán ở screen-local/autoDispose state; khóa owner mới tại Day 17 và Day 22.
- P2-28 account/security/shelter subflow nằm ngoài 32 screen v1: không tạo route ngầm; chỉ enable khi có SRS/contract riêng.

## 8. Gate G1 acceptance

- 32/32 screen có canonical route, nav mode, access, code owner và closure day.
- 50/50 Impact ID có source, target, trigger, data, state IDs, permission, fallback, API refs và planned tests.
- 24/24 State Coverage ID được liên kết tới screen và fallback.
- Mọi route hiện tại được phân loại canonical, compatibility, auxiliary hoặc spike; không còn route mơ hồ.
- Contract không tuyên bố route/provider Phase 2 đã implement.
