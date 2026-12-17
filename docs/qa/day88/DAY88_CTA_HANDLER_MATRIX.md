# Day 88 — CTA/handler traceability cho năm anchor

## Quy ước

- `TEST`: handler/destination được focused widget/router suite thực thi.
- `STATIC + REGRESSION`: route/handler được đối chiếu trong source live và toàn bộ
  regression vẫn PASS; không suy diễn thành device proof.
- Bottom navigation dùng duy nhất `PawMateStatefulNavigationHost` và năm branch
  canonical `/pets`, `/vets/map`, `/health`, `/rescue`, `/profile`.

## Home — P1-07

| CTA | Handler/destination | Evidence | Status |
|---|---|---|---|
| Pet avatar/card | `/pets/:id` | `pet_navigation_test.dart` | TEST |
| Thêm pet | `/pets/create?returnTo=%2Fpets` | `pet_navigation_test.dart` | TEST |
| Tìm kiếm | `/pets/list` | `pet_list_screen.dart`; full regression | STATIC + REGRESSION |
| Thông báo | `/notifications?returnTo=%2Fpets` | `pet_list_screen.dart`; router suite | STATIC + REGRESSION |
| Hồ sơ | `/profile` | `pet_list_screen.dart`; shell navigation suite | TEST |
| Lịch sử sức khỏe | `/health` | `pet_navigation_test.dart` | TEST |
| Đặt lịch nhắc | `/health/reminders` | `pet_navigation_test.dart` | TEST |
| Để sau | reminder snooze +1 giờ; auth/error fallback giữ context | `pet_navigation_test.dart` | TEST |
| Tin khẩn cấp | `/rescue` | `pet_list_screen.dart`; shell navigation suite | TEST |
| Phòng khám gần bạn | `/vets/map` | `pet_navigation_test.dart` | TEST |
| Clinic detail | `/vets/pethome-q7` | `pet_navigation_test.dart` | TEST |
| Nhận nuôi | `/adoption` | `pet_navigation_test.dart` | TEST |

## Vet — P1-08

| CTA | Handler/destination | Evidence | Status |
|---|---|---|---|
| Search/filter | `/vets/list` | `vet_map_screen_test.dart` | TEST |
| Bật định vị/thử lại | refresh với location permission | `vet_map_screen_test.dart` | TEST |
| Marker | mở `VetPreviewSheet` | `vet_map_screen_test.dart` | TEST |
| Xem tất cả | `/vets/list` | `vet_map_screen.dart`; focused suite | STATIC + REGRESSION |
| Thông tin | `/vets/:id?from=map` | `vet_detail_navigation_test.dart` | TEST |
| Gọi ngay | `launchVetCall` | `vet_map_screen_test.dart` | TEST |
| Chỉ đường | `launchVetDirections` | `vet_map_screen_test.dart` | TEST |
| Thông báo | `/notifications?returnTo=%2Fvets%2Fmap` | `vet_map_screen.dart`; router suite | STATIC + REGRESSION |

## Health — P1-12

| CTA | Handler/destination | Evidence | Status |
|---|---|---|---|
| Nhắc nhở sắp tới | `/health/reminders` | `health_timeline_screen_test.dart` | TEST |
| Bộ lọc loại sự kiện | cập nhật filter timeline | `health_timeline_screen_test.dart` | TEST |
| Thêm sự kiện | `/health/events/new?petId=...` | `health_timeline_screen_test.dart` | TEST |
| Đổi pet | reload timeline theo pet được chọn | `health_timeline_screen_test.dart` | TEST |
| Kiến thức/cài đặt | `/health/knowledge` | `health_timeline_screen.dart`; full regression | STATIC + REGRESSION |
| Thông báo | `/notifications?returnTo=%2Fhealth` | `health_timeline_screen.dart`; router suite | STATIC + REGRESSION |

## Rescue — P2-01

| CTA | Handler/destination | Evidence | Status |
|---|---|---|---|
| Báo mất/tạo ca | `/rescue/create` | `rescue_home_live_screen_test.dart` | TEST |
| Mở bản đồ | `/rescue/map` | `rescue_home_live_screen_test.dart` | TEST |
| Chọn ca/Xem chi tiết | `/rescue/:caseId` | `rescue_home_live_screen_test.dart` | TEST |
| Filter | bottom sheet + provider filter | `rescue_home_live_screen_test.dart` | TEST |
| Thông báo | `/notifications?returnTo=%2Frescue` | `rescue_home_screen.dart`; router suite | STATIC + REGRESSION |
| Cài đặt | `/profile/controls` | `rescue_home_screen.dart`; full regression | STATIC + REGRESSION |
| Retry/error recovery | reload, không tạo fixture data | `rescue_home_live_screen_test.dart` | TEST |

## Profile — P1-16

| CTA | Handler/destination | Evidence | Status |
|---|---|---|---|
| Account/edit/settings | `/profile/controls` | `profile_screen_test.dart` | TEST |
| Xem tất cả pet | `/pets` | `profile_screen_test.dart` | TEST |
| Pet preview | selected pet + `/pets/:id` | `profile_screen_test.dart` | TEST |
| Thông báo | `/notifications?returnTo=%2Fprofile` | `profile_screen_test.dart` | TEST |
| Quyền riêng tư | `/profile/privacy` | `profile_screen_test.dart` | TEST |
| Lịch nhắc | `/health/reminders` | `profile_screen_test.dart` | TEST |
| Phòng khám gần bạn | `/vets/list` | `profile_screen_test.dart` | TEST |
| Đăng xuất | logout rồi `/auth/login` | `profile_screen_test.dart` | TEST |

## Kết luận

Không phát hiện CTA enabled thiếu handler/destination trong năm anchor. Đây là
widget/router + source traceability trên Windows; không thay thế Android/iOS
device proof hoặc hosted iOS/VoiceOver.

