# PawMate Phase 1 Test Impact

Ngày audit: 2026-07-08  
Phạm vi: test impact cho Phase 1 UI rebuild và nền tích hợp Phase 2.  
Nguồn: SRS v1.0, Impact_Matrix, repo hiện tại và test commands chạy qua `D:\mp`.

## Baseline test hiện tại

| Khu vực | Lệnh | Kết quả | Kết luận |
|---|---|---|---|
| Mobile full test | `D:\mp\tools\flutter\bin\flutter.bat test` tại `D:\mp\PawMate\mobile` | 48 tests pass | Toolchain/path blocker và contrast blocker đã đóng |
| Mobile bottom nav focused | `D:\mp\tools\flutter\bin\flutter.bat test test/core/widgets/pawmate_bottom_nav_accessibility_test.dart` | Pass | Bottom nav test hiện tại chạy được qua path mới |
| Backend test | `npm test -- --silent` tại `D:\mp\PawMate\backend` | 15 suites / 70 tests pass | Backend Phase 1 baseline xanh |
| Backend build | `npm run build` | Pass | TypeScript build xanh |
| Backend lint | `npm run lint -- --quiet` | Pass | Lint backend xanh |

Mobile full test từng fail cụ thể:

```text
brand text colors meet WCAG contrast thresholds
Expected >= 4.5
Actual: 4.040031477546349
```

Root cause đã xác nhận và sửa: `AppColors.label = #8E7164` trên `surfaceMuted = #F5F3F1` chỉ đạt contrast `4.040031`. Đã đổi `AppColors.label` và `AppColors.icon` sang `#6B554C`, contrast mới trên `surfaceMuted` là `6.263918`. Vẫn cần đối chiếu lại Figma v0.27 trong Day 3 để khóa token cuối cùng.

## Test impact theo module

| Module | Existing proof dùng lại | Gaps trước rebuild | Regression cần chạy |
|---|---|---|---|
| Auth/Onboarding | Login widget test; backend auth tests | Register/OTP/onboarding state chưa đủ coverage theo state sheet | Auth backend tests, login/register/OTP widget tests, OTP expired/error/success states |
| Pet/Home/Profile | Pet backend/domain tests; profile test untracked | Home v0.27 chưa có widget proof; Pet Form item validation cần bám SRS mới | Pet CRUD, Pet Form validation, Home shell, Profile logout/session |
| Vet | Vet provider/screen tests; backend vet/review tests | Visual states map/list/detail chưa cover đủ state coverage | Vet map/list/detail/write review, permission denied, map unavailable, empty/error |
| Health/Reminder/Notification | Health timeline, reminder calendar, notification provider tests | State screen-level empty/loading/error cần rõ hơn | Health timeline, reminder create, notification center, due sync timeout |
| Shared shell | Bottom nav accessibility test pass | Token contrast fail; icon/spacing phải theo v0.27 | `flutter test`, bottom nav, accessibility contrast, overflow large text |

## Regression matrix từ Impact_Matrix cần tạo ở Day 3

Đề xuất format mỗi dòng:

| Impact ID | Source screen | Target screen/state | Shared state/data | Permission | Fallback | Test case |
|---|---|---|---|---|---|---|
| lấy từ SRS | sheet/screen | route hoặc state | provider/API payload | location/camera/notification/auth | offline/empty/error | unit/widget/API/E2E |

Ưu tiên test case:
1. App shell/navigation: active tab, back behavior, no accidental bottom nav on task screens.
2. Auth/session: login/register/OTP/logout/session refresh.
3. Pet/Home: selected pet, add pet, Home entry cards, adoption entry.
4. Vet: location permission, map fallback, detail CTA, review submit.
5. Health/reminder/notification: due reminder sync, empty/error/loading.
6. Phase 2 readiness: API gap tests phải chờ contract, không mock bừa schema chưa có.

## Acceptance gate trước khi coding UI mới

UI rebuild chỉ nên bắt đầu khi:
- Mobile path blocker đã được đóng bằng `D:\mp`.
- Token/accessibility blocker đã được đóng bằng `flutter test` xanh.
- Token decision cuối cùng được ghi trong Day 3 app-shell contract để tránh drift với Figma v0.27.
- Bottom nav primitive có spec cố định theo Figma v0.27.
- Route/data contract cho Phase 1 được mapping từ Impact_Matrix.
- Untracked profile/rescue screens được review: integrate, rewrite, hoặc discard.

## Rủi ro chưa được cover

- Chưa có visual screenshot/golden QA cho v0.27 trong mobile app.
- Chưa có E2E mobile smoke trên emulator/device.
- Figma v0.27 cần MCP/Figma Go khi coding để căn chỉnh, nhưng Day 2 chưa phụ thuộc vào việc export lại design.
- Phase 2 backend chưa có schema, nên chưa thể có integration tests thật cho Rescue/Adoption/Chat/Privacy.
