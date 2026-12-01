# PawMate Day 2 Blockers

Ngày cập nhật: 2026-07-08  
Mục tiêu: đóng blocker Day 1 và ghi rõ blocker còn lại trước khi sang bước Phase 1 contract/audit sâu.

## Blocker đã xử lý

### BLK-01: Flutter/native assets fail vì đường dẫn có dấu cách

Trạng thái: `FIXED`

Hành động:

```powershell
New-Item -ItemType Junction -Path "D:\mp" -Target "D:\My Playground"
```

Verify:

```text
FullName: D:\mp
LinkType: Junction
Target: D:\My Playground
```

Kết quả:
- `flutter test` đã chạy được qua `D:\mp`.
- Lỗi cũ `'D:\My' is not recognized... Building native assets...` không còn xuất hiện.
- Nếu cần chạy mobile test về sau, dùng `D:\mp\PawMate\mobile` và `D:\mp\tools\flutter\bin\flutter.bat`.

Ghi chú Day 4:
- Blocker dấu cách đã hết, nhưng direct `flutter test` có thể vẫn bị chặn ở bước `pub get` do Windows Developer Mode/symlink cho plugin.
- Khi dependencies đã resolved, verification hiện tại dùng được:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test --no-pub
& "D:\mp\tools\flutter\bin\flutter.bat" analyze --no-pub
```

## Blocker còn lại

### BLK-01B: Direct Flutter pub-get cần Windows Developer Mode/symlink

Trạng thái: `OPEN_ENVIRONMENT_BLOCKER`

Lệnh fail hiện tại:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test test/core/widgets/pawmate_bottom_nav_accessibility_test.dart
```

Kết quả fail:

```text
Building with plugins requires symlink support.
Please enable Developer Mode in your system settings.
```

Phân loại:
- Đây là blocker môi trường trước khi test chạy, không phải lỗi widget/app.
- Current shell không chạy quyền admin; registry Developer Mode không đọc được nên chưa tự bật được.

Workaround đã verify:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test --no-pub test/core/widgets/pawmate_bottom_nav_accessibility_test.dart
& "D:\mp\tools\flutter\bin\flutter.bat" test --no-pub
& "D:\mp\tools\flutter\bin\flutter.bat" analyze --no-pub
```

Kết quả Day 4:
- Focused bottom nav: pass, 3 tests.
- Full Flutter suite: pass, 56 tests.
- Analyze: pass.

### BLK-02: Mobile accessibility contrast fail

Trạng thái: `FIXED`

Lệnh fail trước khi sửa:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test
```

Kết quả fail trước khi sửa:

```text
Expected: a value greater than or equal to <4.5>
Actual: <4.040031477546349>
test/accessibility/accessibility_guidelines_test.dart:18
```

Root cause đã xác nhận:
- Fail không nằm ở `primary500`; `#A04100` vẫn đạt contrast với chữ trắng.
- Fail nằm ở `AppColors.label = #8E7164` trên `AppColors.surfaceMuted = #F5F3F1`, contrast chỉ đạt `4.040031`.

Fix đã áp dụng:
- `mobile/lib/app/theme/app_tokens.dart`
- `AppColors.label` và `AppColors.icon`: `#8E7164` -> `#6B554C`.
- Contrast mới của `#6B554C` trên `#F5F3F1`: `6.263918`.

Verify sau sửa:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test test/accessibility/accessibility_guidelines_test.dart
& "D:\mp\tools\flutter\bin\flutter.bat" test
```

Kết quả:
- Focused accessibility: pass.
- Full mobile test: 48 tests pass.

### BLK-03: Phase 2 backend schema gap

Trạng thái: `OPEN_PLANNING_BLOCKER`

Backend Prisma hiện có models:
`User`, `Session`, `Pet`, `Vet`, `VetService`, `Review`, `ReviewHelpfulVote`, `ReviewReport`, `HealthRecord`, `Reminder`, `Notification`.

Chưa có models/API contract cho:
- Rescue/lost case
- Adoption/request/shelter
- Chat/comment/media
- Privacy/preference defaults

Tác động:
- Không triển khai Phase 2 integration thật trước khi có contract/migration.
- Có thể viết planning/test matrix trước, nhưng không được bịa backend behavior.

### BLK-04: Dirty worktree và untracked feature screens

Trạng thái: `OPEN_REVIEW_BLOCKER`

Các điểm cần kiểm soát:
- `mobile/lib/features/profile/` và `mobile/lib/features/rescue/presentation/` đang untracked.
- `mobile/lib/app/router/app_router.dart` đang route tới `ProfileScreen` và `RescueHomeScreen`.
- Không coi các màn này là final cho tới khi review/test và quyết định integrate hoặc rewrite.

Tác động:
- Không revert tự động.
- Trước khi Day 3/Day 4 coding, phải phân loại từng untracked screen theo reuse decision.

## Baseline pass

Backend sanity đã pass:

```powershell
npm test -- --silent
npm run build
npm run lint -- --quiet
```

Kết quả:
- Test: 15 suites / 70 tests pass.
- Build: pass.
- Lint: pass.

Mobile focused proof:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test test/core/widgets/pawmate_bottom_nav_accessibility_test.dart
```

Kết quả: pass.

Mobile full proof sau khi đóng BLK-02:

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test
```

Kết quả: 48 tests pass.

## Khuyến nghị trước Day 3

1. Ghi nhận `#6B554C` là token label/icon tạm thời đã có WCAG proof, cần đối chiếu Figma v0.27 trong Day 3 app-shell contract.
2. Tạo trace matrix SRS -> route/state/API/test trước khi bắt đầu viết UI mới.
3. Review untracked profile/rescue code để tránh build UI mới đè lên spike chưa được duyệt.
