# PawMate Phase 1 Old-Code Reuse Audit

Ngày audit: 2026-07-08  
Baseline yêu cầu: `PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx`, `PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx` và Figma v0.27.  
Repo audit: `D:\My Playground\PawMate` qua junction kiểm thử `D:\mp`.

## Kết luận nhanh

Phase 1 cũ có nhiều phần domain/API/test còn dùng được, nhưng phần presentation UI phải xem là rebuild theo v0.27. Không nên viết Phase 2 UI hoặc schema mới trước khi khóa lại token, app shell, route contract và state contract của Phase 1.

## Bảng quyết định theo module

| Module | Quyết định | Lý do chính | File/module liên quan | Rủi ro | Test cần giữ/chạy |
|---|---|---|---|---|---|
| Auth/Onboarding (`01_Onboarding`-`04_OTP_Verification`) | Reuse có chỉnh sửa | Route và auth API đã có; UI/state cần align lại theo SRS v1.0 và v0.27 | `mobile/lib/app/router/app_router.dart`, `backend/src/routes/auth.routes.ts`, `mobile/test/features/auth/login_screen_test.dart` | OTP/error/success state dễ lệch SRS; onboarding draft data cần kiểm tra lại | Auth screen tests, backend auth tests, widget overflow/contrast |
| Pet/Home/Profile (`05_Pet_List`, `06_Pet_Form`, `07_Home_Screen`, `16_Profile`) | Domain reuse, UI rewrite | Pet CRUD/backend có nền; Home/Profile visual mới khác bản cũ; profile/rescue screen hiện untracked chưa coi là final | `backend/src/routes/pet.routes.ts`, `mobile/lib/features/pets`, `mobile/lib/features/profile`, `mobile/lib/app/router/app_router.dart` | Home mới có `Xem thêm`/`Nhận nuôi`; nút thêm thú cưng chỉ còn đúng entry; state selected pet ảnh hưởng Health/Home/Profile | Pet tests, profile widget tests, Home golden/widget smoke sau rebuild |
| Vet (`08_Vet_Map`-`11_Write_Review`) | Reuse có chỉnh sửa | Backend/schema Vet/Review đã tồn tại; UI map/list/detail/review phải rebuild theo v0.27 và state coverage | `backend/src/routes/vet.routes.ts`, `backend/prisma/schema.prisma`, `mobile/lib/features/vets`, `mobile/test/features/vets` | Location permission, map service unavailable, call/direction CTA, review duplicate/report state | Vet provider/screen tests, map fallback tests, backend vet/review tests |
| Health/Reminder/Notification (`12_Health_Timeline`-`15_Notification_Center`) | Reuse có chỉnh sửa | HealthRecord/Reminder/Notification schema và tests đã có; visual/state phải align lại | `backend/src/routes/reminder.routes.ts`, `mobile/lib/features/health`, `mobile/lib/features/notifications` | Due reminder sync đang có timeout handling mới; cần xác nhận UX theo SRS | Health/reminder/notification tests, backend reminder tests |
| Shared shell/router/theme/components | Reuse có chỉnh sửa mạnh | GoRouter và bottom nav đã có 5 tab, nhưng token/theme đang lệch design system và app shell cần khóa theo v0.27 | `mobile/lib/app/router/app_router.dart`, `mobile/lib/app/theme/app_tokens.dart`, `mobile/lib/core/widgets/pawmate_bottom_nav.dart` | `app_tokens.dart` đang dùng `primary500=#A04100` trong khi `docs/design/day1_design_system.md` ghi `#B54D1D`; contrast test đang fail | `flutter test`, bottom nav accessibility, token contrast test |
| Route `/community` placeholder | Remove hoặc defer | Không nằm trong nav Phase 1/Phase 2 hiện tại; cần tránh dev hiểu nhầm là pillar chính | `mobile/lib/app/router/app_router.dart` | Xóa ngay có thể ảnh hưởng test/route cũ nếu còn deep link | Route audit trước khi remove |

## Chi tiết reuse theo cụm

### 1. Auth/Onboarding

Quyết định: `Reuse có chỉnh sửa`.

Giữ:
- Backend auth routes và session flow hiện có.
- Router paths `/launch`, `/onboarding`, `/auth/login`, `/auth/register`, `/auth/otp`.
- Test nền cho login và auth behavior.

Sửa:
- Rebuild UI theo v0.27, không bê layout cũ.
- Bổ sung/kiểm tra state từ SRS: login/register success-fail, OTP expired, OTP error, pending verification.
- Kiểm tra dữ liệu truyền giữa register -> OTP, onboarding draft -> pet profile/home.

Không làm ở Day 2:
- Không viết lại auth UI.
- Không đổi API contract nếu chưa có mapping SRS item -> API/test.

### 2. Pet/Home/Profile

Quyết định: `Domain reuse, UI rewrite`.

Giữ:
- Pet backend model/routes, provider/domain nếu không conflict field SRS.
- Navigation entry `/pets`, `/pets/create`, `/pets/:id`, `/profile`.

Sửa:
- Home Screen phải theo SRS/Figma v0.27, có entry `Xem thêm` và `Nhận nuôi` như user đã chỉnh.
- Pet Form cần dùng field đúng SRS mới và kiểm tra validation từng item.
- Profile screen hiện nằm trong untracked folder, chỉ coi là spike/reference cho tới khi review file và test pass trong gate chính.

Remove/defer:
- Nút floating `+` màu cam thêm thú cưng không được xuất hiện lặp ở các màn khác nếu SRS chỉ giữ entry trên Home.

### 3. Vet

Quyết định: `Reuse có chỉnh sửa`.

Giữ:
- Prisma models `Vet`, `VetService`, `Review`, `ReviewHelpfulVote`, `ReviewReport`.
- Backend search/nearby/detail/review/report endpoints.
- Existing vet provider/screen tests vì đang tạo được baseline hành vi.

Sửa:
- Rebuild visual map/list/detail/write review theo v0.27.
- Bổ sung state coverage: permission denied, map service unavailable, empty result, loading, network error.
- Khóa contract cho call/direction/review helpful/report để không lệch SRS.

### 4. Health/Reminder/Notification

Quyết định: `Reuse có chỉnh sửa`.

Giữ:
- Prisma models `HealthRecord`, `Reminder`, `Notification`.
- Existing health/reminder tests.
- Timeout handling trong notification provider nếu review xác nhận không phá UX.

Sửa:
- Align layout/tokens và active nav theo v0.27.
- Kiểm tra shared state `selectedPet`, due reminder, notification center, quiet hours nếu SRS yêu cầu.
- Thêm tests cho empty/error/loading screen-level states.

### 5. Shared Shell

Quyết định: `Reuse có chỉnh sửa mạnh`.

Giữ:
- GoRouter là nền route hiện có.
- Bottom nav 5 labels: `Home / Vet / Health / Rescue / Profile`.

Sửa bắt buộc trước UI rebuild:
- `mobile/lib/app/theme/app_tokens.dart` phải reconcile với `docs/design/day1_design_system.md` và Figma v0.27.
- `mobile/lib/core/widgets/pawmate_bottom_nav.dart` phải khóa icon, active state, spacing, label alignment theo Figma v0.27.
- Tạo primitive state components cho loading/empty/error/offline trước khi lắp màn.

## Phase 2 backend gap cần ghi sớm

Backend schema hiện chưa có models cho Rescue, Adoption, Chat, Privacy/Preference. Đây là gap Phase 2, không phải lỗi Phase 1. Trước khi triển khai Phase 2 cần tạo API/data contract riêng và migration plan.

## Spike/proof còn cần làm

1. Đọc kỹ các sheet `Impact_Matrix` để khóa route/data/event contract theo từng screen.
2. So sánh Figma v0.27 với `app_tokens.dart` để quyết định token chính thức.
3. Review untracked `mobile/lib/features/profile` và `mobile/lib/features/rescue/presentation` trước khi đưa vào baseline.
4. Xác nhận `/community` còn cần giữ route/deep link hay bỏ khỏi Phase 1/2.
