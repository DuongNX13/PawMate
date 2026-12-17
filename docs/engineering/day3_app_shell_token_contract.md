# PawMate Day 3 App Shell And Token Contract

Ngày: 2026-07-08  
Trạng thái: `WORKING CONTRACT`, chưa phải visual-final.  
Nguồn: SRS v1.0, Figma v0.27, `docs/design/day1_design_system.md`, repo mobile hiện tại.

## Mục tiêu

Khóa phần nền trước khi rebuild UI mới:
- token màu tối thiểu phải đạt accessibility;
- app shell không đổi navigation ngoài SRS;
- router và bottom nav có mapping rõ;
- state/error/loading không bị xử lý rời rạc từng màn.

## Token quyết định trong Day 3

| Token | Giá trị hiện tại | Quyết định Day 3 | Lý do | Proof |
|---|---:|---|---|---|
| `AppColors.label` | `#6B554C` | Giữ sau fix | Secondary text/hint trên surface muted phải đạt WCAG | Contrast trên `#F5F3F1` = `6.263918` |
| `AppColors.icon` | `#6B554C` | Giữ đồng bộ với label | Icon không active cần cùng tone secondary readable | Covered gián tiếp qua `flutter test` |
| `AppColors.primary500` | `#A04100` | Giữ tạm, cần Figma visual check | Không phải root cause contrast fail; đổi primary sẽ tạo visual churn ngoài blocker | White contrast = `6.459878` |
| `AppColors.primary700` | `#572000` | Giữ tạm, cần Figma visual check | Đang đạt contrast cao; cần so với `day1_design_system.md` (`#8A3512`) trước khi đổi | White contrast = `13.028491` |

Ghi chú: `docs/design/day1_design_system.md` ghi `primary-500 = #B54D1D` và `primary-700 = #8A3512`. Hai màu đó cũng đạt contrast, nhưng Day 3 chưa đổi vì blocker thực tế nằm ở `label`. Trước UI rebuild, cần so sánh trực tiếp Figma v0.27 để quyết định giữ warm-code palette hay quay về Day 1 token.

## App shell contract

Bottom nav giữ đúng 5 mục:

| Tab | Route hiện tại | Screen hiện tại | Quy tắc |
|---|---|---|---|
| Home | `/pets` | `PetHomeScreen` | Phase 1 Home/P1-07 giữ làm entry sau auth; P1-05 Pet List tách sang `/pets/list` |
| Vet | `/vets/list` | `VetListScreen` | Vet là Phase 1 core flow, không đổi thành Adopt |
| Health | `/health` | `HealthTimelineScreen` | Health/Reminder dùng selected pet/shared state |
| Rescue | `/rescue` | `RescueHomeScreen` | Phase 2 entry; hiện code chỉ là spike, chưa final v0.27 |
| Profile | `/profile` | `ProfileScreen` | Profile hiện untracked, cần review trước khi baseline |

Không được tự thêm `P2-00 Home Dashboard` hoặc đổi nav thành `Home / Rescue / Adopt / Health / Profile`. Adoption nếu làm Phase 2 phải đi theo entry/flow được SRS/Figma chốt, không làm thay đổi shell Phase 1.

### Quyết định route Home trong Day 3

Quyết định: giữ `/pets` là route Home/top-level hiện tại trong vòng rebuild Phase 1.

Lý do:
- `P1-07 Home Screen` trong `Impact_Matrix` đang được trace về `/pets`.
- `PawMateBottomNav` hiện trỏ tab Home tới `/pets`.
- Existing tests và route hiện tại đã dùng `/pets` như entry sau auth.
- Đổi ngay sang `/home` sẽ tạo regression không cần thiết trước khi UI rebuild bắt đầu.

Quy tắc triển khai:
- Widget Home đã tách khỏi list thành `PetHomeScreen`; route public `/pets` vẫn giữ cho P1-07 Home.
- P1-05 Pet List dùng route riêng `/pets/list`; phải khai báo trước `/pets/:id` trong router để không bị match nhầm thành pet detail id.
- Nếu sau này Product muốn route `/home`, phải làm migration riêng: thêm `/home`, redirect `/pets -> /home`, cập nhật bottom nav/tests/deep-link notes trong cùng một ticket.
- Không dùng `/community` làm Home hoặc Adoption entry nếu SRS không yêu cầu.

## Router contract hiện tại

| Route | Trạng thái reuse | Ghi chú Day 3 |
|---|---|---|
| `/launch` | Reuse có chỉnh sửa | Gate onboarding/session |
| `/onboarding` | Reuse có chỉnh sửa | Cần map onboarding draft vào auth/pet |
| `/auth/login` | Reuse có chỉnh sửa | Login success -> Home |
| `/auth/register` | Reuse có chỉnh sửa | Register -> OTP |
| `/auth/otp` | Reuse có chỉnh sửa | OTP success/fail/expired states |
| `/pets` | Reuse có chỉnh sửa mạnh | Day 3 quyết định giữ làm Home route hiện tại; rebuild nội dung `P1-07 Home Screen` trên route này |
| `/pets/list` | Reuse có chỉnh sửa mạnh | Day 4 tách thành route P1-05 Pet List; mở từ Home `Xem thêm` và giữ list context khi back từ pet detail |
| `/pets/create` | Reuse có chỉnh sửa | Pet Form theo SRS mới |
| `/pets/:id` | Reuse có chỉnh sửa | Pet detail/profile |
| `/vets/map` | Reuse có chỉnh sửa | Location/map fallback states |
| `/vets/list` | Reuse có chỉnh sửa | Vet list/search/filter |
| `/vets/:id` | Reuse có chỉnh sửa | Vet detail/review sheet |
| `/health` | Reuse có chỉnh sửa | Timeline and health entry |
| `/health/events/new` | Reuse có chỉnh sửa | P1-13 Add Health Event; task/form route, không có bottom nav, mở từ `/health` với optional `petId` |
| `/health/reminders` | Reuse có chỉnh sửa | Reminder calendar |
| `/notifications` | Reuse có chỉnh sửa | Notification center |
| `/community` | Defer/remove decision | Không nằm trong current bottom nav; không dùng làm Phase 2 pillar nếu SRS không yêu cầu |
| `/profile` | Spike/proof thêm | Screen hiện untracked |
| `/rescue` | Spike/proof thêm | Screen hiện untracked and outdated vs v0.27 Rescue |

## Definition of Done trước UI rebuild

1. `flutter test` pass qua `D:\mp`.
2. Backend sanity pass.
3. App-shell/token contract này được dùng làm input cho Codex-only implementation.
4. `day3_srs_impact_trace.md` được dùng để tạo testcase và route/API contract.
5. Profile/Rescue untracked screens được quyết định: integrate, rewrite, hoặc discard.

## Verification đã chạy

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test test/accessibility/accessibility_guidelines_test.dart
& "D:\mp\tools\flutter\bin\flutter.bat" test
npm test -- --silent
npm run build
npm run lint -- --quiet
```

Kết quả:
- Mobile focused accessibility: pass.
- Mobile full test: 48 tests pass.
- Backend test: 15 suites / 70 tests pass.
- Backend build/lint: pass.
