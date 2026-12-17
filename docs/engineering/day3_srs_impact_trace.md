# PawMate Day 3 SRS Impact Trace Seed

Ngày tạo: 2026-07-08

Nguồn: hai sheet `Impact_Matrix` trong SRS v1.0. File này là trace seed để mapping SRS -> route/state/API/test, không thay thế nội dung SRS gốc.

## Phase 1

- Source workbook: `D:\mp\PawMate\docs\product\srs_v027_08-07-2026_impact_matrix\PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx`
- Impact rows: 22

| Impact ID | Priority | Module | Source | Trigger | Target | Route/API hint | Shared state | Permission | Fallback | Regression test seed |
|---|---|---|---|---|---|---|---|---|---|---|
| P1-IM-001 | P1 | Onboarding/Auth | P1-01 Onboarding | Tap Tiếp tục sau khi nhập pet draft | P1-02 Login hoặc P1-03 Register | /auth/login | onboarding_draft lưu local | Guest; chưa đọc dữ liệu account | ST-01/ST-02/ST-03/ST-04 |  |
| P1-IM-002 | P0 | Auth | P1-02 Login | Submit Đăng nhập | P1-07 Home Screen | /pets | auth_session, current_user, notification_count | Guest submit; sau success mới vào dữ liệu account | ST-02/ST-03/ST-07/ST-08/ST-10 |  |
| P1-IM-003 | P2 | Auth | P1-02 Login | Tap Đăng ký ngay | P1-03 Register | /auth/register | registration_draft | Guest | ST-02/ST-03 |  |
| P1-IM-004 | P0 | Auth | P1-03 Register | Submit Tạo tài khoản | P1-04 OTP Verification | /auth/otp | registration_draft, pending_otp | Guest; account chưa active trước OTP | ST-02/ST-03/ST-09/ST-10 |  |
| P1-IM-005 | P0 | Auth | P1-04 OTP Verification | Submit Xác minh | P1-07 Home Screen | /pets | auth_session, verified_contact, current_user | Chỉ owner của contact được xác minh | ST-02/ST-03/ST-17/ST-18 |  |
| P1-IM-006 | P1 | Auth | P1-04 OTP Verification | Tap Gửi lại mã | P1-04 OTP Verification | /auth/otp | pending_otp reset, resend_count | Owner contact; rate limit | ST-17/ST-18 |  |
| P1-IM-007 | P0 | Pet | P1-07 Home Screen | Tap pet avatar/card | P1-05 Pet List hoặc Pet detail theo implementation | /pets | selected_pet | Chỉ owner account | ST-01/ST-02/ST-03/ST-05 |  |
| P1-IM-008 | P0 | Pet | P1-07 Home Screen | Tap Thêm thú cưng | P1-06 Pet Form | /pets/create | pet_form_draft | Authenticated owner | ST-01/ST-02/ST-03 |  |
| P1-IM-009 | P1 | Pet | P1-05 Pet List | Tap Thêm thú cưng | P1-06 Pet Form | /pets/create | pet_form_draft | Authenticated owner | ST-01/ST-02/ST-03 |  |
| P1-IM-010 | P0 | Pet | P1-06 Pet Form | Tap Lưu hồ sơ | P1-05 Pet List / P1-07 Home Screen | /pets | pet_profile list, selected_pet | Owner-only | ST-01/ST-02/ST-03/ST-11/ST-12 |  |
| P1-IM-011 | P0 | Home/Vet | P1-07 Home Screen | Tap Tìm bác sĩ / clinic card | P1-08 Vet Finder Map hoặc P1-10 Vet Detail | /vets/map | clinic_search_filter | Location optional; public clinic data | ST-02/ST-03/ST-06/ST-23 |  |
| P1-IM-012 | P0 | Vet | P1-08 Vet Finder Map | Search/filter/map marker tap | P1-09 Vet List hoặc P1-10 Vet Detail | /vets/list | clinic_search_filter, selected_clinic | Public read; location permission optional | ST-02/ST-03/ST-06/ST-23 |  |
| P1-IM-013 | P0 | Vet | P1-09 Vet List | Tap clinic card | P1-10 Vet Detail | /vets/:id | selected_clinic | Public read | ST-01/ST-02/ST-03/ST-06 |  |
| P1-IM-014 | P1 | Vet | P1-10 Vet Detail | Tap Gọi ngay | Native phone dialer | /vets/:id | external_intent_log nếu có | Chỉ enabled nếu có phone | ST-06/ST-23 |  |
| P1-IM-015 | P1 | Vet | P1-10 Vet Detail | Tap Chỉ đường | Native map/navigation | /vets/:id | external_intent_log nếu có | Cần tọa độ hoặc địa chỉ hợp lệ | ST-06/ST-23 |  |
| P1-IM-016 | P1 | Vet | P1-10 Vet Detail | Tap viết review | P1-11 Write Review | /vets/:id/review-sheet | review_draft | Authenticated user; theo rule review | ST-01/ST-02/ST-03/ST-12 |  |
| P1-IM-017 | P0 | Health | P1-07 Home Screen | Tap lịch nhắc sức khỏe | P1-12 Health Timeline / P1-14 Reminder Calendar | /health | selected_pet, health_filter | Owner-only pet health data | ST-01/ST-02/ST-03/ST-05 |  |
| P1-IM-018 | P0 | Health | P1-12 Health Timeline | Tap Add event FAB | P1-13 Add Health Event | /health/event-sheet | health_event_draft | Owner-only | ST-01/ST-02/ST-03 |  |
| P1-IM-019 | P0 | Health | P1-13 Add Health Event | Tap Lưu sự kiện | P1-12 Health Timeline / P1-14 Reminder Calendar | /health | health_event list, next_reminder | Owner-only | ST-01/ST-02/ST-03/ST-11/ST-12 |  |
| P1-IM-020 | P1 | Notification | Header bell / push | Open notification center | P1-15 Notification Center | /notifications | notification_list, unread_count | Account owner | ST-01/ST-02/ST-03/ST-05 |  |
| P1-IM-021 | P0 | Notification | P1-15 Notification Center | Tap notification item | Target screen theo notification type | /notifications | unread_count, selected target | Account owner; target permission vẫn phải check | ST-01/ST-02/ST-03/ST-05 |  |
| P1-IM-022 | P1 | Profile | Bottom nav Profile | Tap Profile | P1-16 Profile | /profile | account_profile | Authenticated owner | ST-01/ST-02/ST-03 |  |

## Phase 2

- Source workbook: `D:\mp\PawMate\docs\product\srs_v027_08-07-2026_impact_matrix\PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx`
- Impact rows: 28

| Impact ID | Priority | Module | Source | Trigger | Target | Route/API hint | Shared state | Permission | Fallback | Regression test seed |
|---|---|---|---|---|---|---|---|---|---|---|
| P2-IM-001 | P0 | Rescue | Bottom nav Rescue | Tap Rescue tab | P2-01 Rescue Home | /rescue | lost_case_filter, nearby_radius | Authenticated user; public lost cases | ST-01/ST-02/ST-03/ST-05/ST-23 |  |
| P2-IM-002 | P0 | Rescue | P2-01 Rescue Home | Tap Báo mất CTA | P2-02 Create Lost Alert | /rescue/create | lost_case_draft | Authenticated owner | ST-01/ST-02/ST-03 |  |
| P2-IM-003 | P0 | Rescue | P2-01 Rescue Home | Tap case card trong 5 ca gần nhất | P2-04 Case Detail | /rescue/:caseId | selected_lost_case | Viewer được xem case public | ST-01/ST-02/ST-03/ST-05 |  |
| P2-IM-004 | P0 | Rescue | P2-01 Rescue Home | Tap map preview | P2-05 Rescue Map | /rescue/map | lost_case_filter | Cần location để tính gần bạn; fallback list nếu thiếu quyền | ST-02/ST-03/ST-23 |  |
| P2-IM-005 | P1 | Rescue | P2-02 Create Lost Alert | Tap chọn ảnh/video | System media picker | /rescue/create | lost_case_draft.media | Owner draft; media privacy check | ST-02/ST-03/ST-19/ST-20 |  |
| P2-IM-006 | P0 | Rescue | P2-02 Create Lost Alert | Tap Chọn trên bản đồ | Map picker / location selector | /rescue/create | lost_case_draft.location | Owner draft; không public số nhà | ST-02/ST-03/ST-23 |  |
| P2-IM-007 | P0 | Rescue | P2-02 Create Lost Alert | Tap Tiếp tục | P2-03 Lost Info Form | /rescue/create/details | lost_case_draft | Owner draft | ST-01/ST-02/ST-03/ST-11/ST-12 |  |
| P2-IM-008 | P0 | Rescue | P2-03 Lost Info Form | Tap Đăng tin tìm | P2-04 Case Detail / P2-01 Rescue Home | /rescue | lost_case created, status=Chưa thấy, list cache invalidated | Owner-only create | ST-01/ST-02/ST-03/ST-11/ST-12 |  |
| P2-IM-009 | P0 | Rescue | P2-04 Case Detail | Tap Bình luận | P2-06 Case Comment | /rescue/:caseId/comment | selected_lost_case, comment_draft | Authenticated viewer; owner cũng comment được | ST-01/ST-02/ST-03/ST-18/ST-21 |  |
| P2-IM-010 | P0 | Rescue | P2-04 Case Detail | Owner mở đổi trạng thái | P2-07 Case Status Update | /rescue/:caseId/status | selected_lost_case_status | Owner-only; viewer không thấy CTA | ST-01/ST-02/ST-03/ST-21 |  |
| P2-IM-011 | P0 | Rescue | P2-06 Case Comment | Tap gửi bình luận | P2-08 Case Discussion hoặc ở lại P2-06 | /rescue/:caseId/comment | case_comments, unread/thread count | Authenticated; moderation/trust rule | ST-01/ST-02/ST-03/ST-18/ST-19/ST-20 |  |
| P2-IM-012 | P0 | Rescue | P2-07 Case Status Update | Tick xác nhận và tap Lưu trạng thái | ST-22 Status Update Success / P2-04 Case Detail | /rescue/:caseId | lost_case.status, rescue_list_cache, map_marker_status | Owner-only | ST-01/ST-02/ST-03/ST-21/ST-22 |  |
| P2-IM-013 | P0 | Rescue | P2-05 Rescue Map | Tap marker/bottom sheet card | P2-04 Case Detail | /rescue/:caseId | selected_lost_case | Viewer public case | ST-01/ST-02/ST-03/ST-23 |  |
| P2-IM-014 | P1 | Rescue | P2-05 Rescue Map | Tap filter chips | P2-05 Rescue Map | /rescue/map | lost_case_filter | Viewer public case | ST-02/ST-03/ST-05/ST-23 |  |
| P2-IM-015 | P1 | Rescue | P2-08 Case Discussion | Send message/comment from composer | P2-08 Case Discussion | /rescue/:caseId/discussion | case_thread | Authenticated participant; write disabled nếu case đóng theo rule | ST-01/ST-02/ST-03/ST-18/ST-19/ST-20 |  |
| P2-IM-016 | P0 | Adoption | Bottom nav/adoption entry | Open Nhận nuôi | P2-09 Adoption Swipe Deck | /adoption | adoption_filter, current_pet_card | Authenticated adopter | ST-01/ST-02/ST-03/ST-05 |  |
| P2-IM-017 | P1 | Adoption | P2-09 Adoption Swipe Deck | Swipe left | P2-09 Adoption Swipe Deck next card | /adoption | adoption_seen_list | Authenticated adopter; không apply listing của mình | ST-01/ST-02/ST-03/ST-05 |  |
| P2-IM-018 | P0 | Adoption | P2-09 Adoption Swipe Deck | Swipe right / heart | P2-11 Adoption Request Form hoặc P2-10 Adoption Profile theo flow | /adoption/:petId | selected_adoption_listing, adoption_request_draft | Authenticated adopter | ST-01/ST-02/ST-03 |  |
| P2-IM-019 | P0 | Adoption | P2-10 Adoption Profile | Tap Gửi yêu cầu nhận nuôi | P2-11 Adoption Request Form | /adoption/:petId/request | adoption_request_draft | Adopter only; listing còn mở | ST-01/ST-02/ST-03/ST-14 |  |
| P2-IM-020 | P0 | Adoption | P2-11 Adoption Request Form | Submit Gửi yêu cầu | ST-14 Adoption Request Submitted / P2-12 Shelter Chat | /adoption/chat/:threadId | adoption_request status, chat_thread | Authenticated adopter; shelter/owner xem ở flow quản lý riêng | ST-01/ST-02/ST-03/ST-11/ST-12/ST-14 |  |
| P2-IM-021 | P1 | Adoption | P2-12 Shelter Chat | Send message | P2-12 Shelter Chat | /adoption/chat/:threadId | shelter_chat messages, unread count | Chỉ hai bên request thấy chat | ST-01/ST-02/ST-03/ST-18/ST-19/ST-20 |  |
| P2-IM-022 | P1 | Health | Health tab / Home entry | Open Health Hub | P2-13 Health Hub | /health/knowledge | selected_pet, health_content_filter | Authenticated; pet data owner-only | ST-01/ST-02/ST-03/ST-05 |  |
| P2-IM-023 | P1 | Health | P2-13 Health Hub | Tap emergency/vet help | P1-08 Vet Map hoặc P1-10 Vet Detail | /vets/map | clinic_search_filter | Location optional | ST-02/ST-03/ST-06/ST-23 |  |
| P2-IM-024 | P1 | Settings | P2-16 Profile Controls | Tap Notification row | P2-14 Notification Preferences | /profile/notifications | notification_preferences | Owner-only | ST-01/ST-02/ST-03 |  |
| P2-IM-025 | P1 | Settings | P2-14 Notification Preferences | Tap Lưu thay đổi | P2-16 Profile Controls hoặc toast success | /profile/controls | notification_preferences | Owner-only; OS permission may block | ST-01/ST-02/ST-03/ST-11/ST-12 |  |
| P2-IM-026 | P0 | Privacy | P2-16 Profile Controls | Tap Privacy row | P2-15 Privacy Defaults | /profile/privacy | privacy_defaults | Owner-only | ST-01/ST-02/ST-03 |  |
| P2-IM-027 | P0 | Privacy | P2-15 Privacy Defaults | Tap Lưu thay đổi | P2-16 Profile Controls hoặc toast success | /profile/controls | privacy_defaults | Owner-only | ST-01/ST-02/ST-03/ST-11/ST-12 |  |
| P2-IM-028 | P2 | Profile | P2-16 Profile Controls | Tap account/security/shelter rows | Account/security/shelter subflow | /profile/controls | profile_controls | Owner-only; shelter verification tùy role | ST-01/ST-02/ST-03/ST-12 |  |

## Day 3 gaps cần xử lý trước UI rebuild

- Các route Phase 2 trong bảng là route/API hint, chưa phải implementation thật vì backend schema Phase 2 chưa có Rescue/Adoption/Chat/Privacy/Preference.
- Các route task/detail cần được khóa trong router contract trước khi dev UI mới.
- Test case cụ thể sẽ được tách từ từng Impact ID ở bước test-case design; hiện file này giữ trace seed để không mất source row.
