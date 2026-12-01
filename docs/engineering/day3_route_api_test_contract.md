# PawMate Day 3 Route/API/Test Contract

Nguồn: `Impact_Matrix` trong hai SRS v1.0, router hiện tại, backend route/schema hiện tại và test suite hiện có.

## Quyết định chính

- Giữ `/pets` là route Home/top-level hiện tại cho `P1-07 Home Screen` trong Phase 1 rebuild. Không thêm `/home` ở Day 3 để tránh phá route/test cũ khi chưa có migration rõ.

- Nếu cần `/home` sau này, tạo ticket migration riêng gồm redirect `/pets -> /home`, cập nhật bottom nav, deep link, test và SRS impact.

- Phase 2 route trong bảng là planned route. Rescue/Adoption/Privacy/Preference chưa có backend schema/API đủ, nên chưa coi là implementation-ready.

- Figma MCP hiện đang chọn text OTP, chưa chọn bottom nav v0.27; bottom-nav visual spec vẫn cần Figma-node proof trước khi đổi UI.

## Current route baseline

| Route | Status | Ghi chú |
| --- | --- | --- |
| /launch | CURRENT | Launch/splash route |
| /onboarding | CURRENT | P1-01 Onboarding |
| /auth/login | CURRENT | P1-02 Login |
| /auth/register | CURRENT | P1-03 Register |
| /auth/otp | CURRENT | P1-04 OTP Verification |
| /pets | CURRENT | Home tab target and P1-07 rebuild route |
| /pets/list | CURRENT | P1-05 Pet List, opened from Home `Xem thêm` |
| /pets/create | CURRENT | P1-06 Pet Form |
| /pets/:id | CURRENT | Pet detail route |
| /vets/map | CURRENT | P1-08 Vet Finder Map |
| /vets/list | CURRENT | P1-09 Vet List |
| /vets/:id | CURRENT | P1-10 Vet Detail |
| /health | CURRENT | P1-12 Health Timeline |
| /health/reminders | CURRENT | P1-14 Reminder Calendar |
| /notifications | CURRENT | P1-15 Notification Center |
| /profile | CURRENT | P1-16 Profile |
| /rescue | CURRENT SPIKE | Existing Phase 2 placeholder; must be rewritten to v0.27/SRS |

## Phase 1 route/API/test mapping

| Impact ID | Priority | Module | Flow | Route | Route status | API/data contract | Test target | Fallback/state |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1-IM-001 | P1 | Onboarding/Auth | P1-01 Onboarding -> P1-02 Login hoặc P1-03 Register | /auth/login | CURRENT/REUSE | /auth/register, /auth/login, /auth/verify-otp, /pets | Auth route/provider tests + app navigation smoke | ST-01/ST-02/ST-03/ST-04 |
| P1-IM-002 | P0 | Auth | P1-02 Login -> P1-07 Home Screen | /auth/login | CURRENT/REUSE | /auth/register, /auth/login, /auth/verify-otp, /pets | Auth route/provider tests + app navigation smoke | ST-02/ST-03/ST-07/ST-08/ST-10 |
| P1-IM-003 | P2 | Auth | P1-02 Login -> P1-03 Register | /auth/login | CURRENT/REUSE | /auth/register, /auth/login, /auth/verify-otp | Auth route/provider tests + app navigation smoke | ST-02/ST-03 |
| P1-IM-004 | P0 | Auth | P1-03 Register -> P1-04 OTP Verification | /auth/register | CURRENT/REUSE | /auth/register, /auth/login, /auth/verify-otp | Auth route/provider tests + app navigation smoke | ST-02/ST-03/ST-09/ST-10 |
| P1-IM-005 | P0 | Auth | P1-04 OTP Verification -> P1-07 Home Screen | /auth/otp | CURRENT/REUSE | /auth/register, /auth/login, /auth/verify-otp, /pets | Auth route/provider tests + app navigation smoke | ST-02/ST-03/ST-17/ST-18 |
| P1-IM-006 | P1 | Auth | P1-04 OTP Verification -> P1-04 OTP Verification | /auth/otp | CURRENT/REUSE | /auth/register, /auth/login, /auth/verify-otp | Auth route/provider tests + app navigation smoke | ST-17/ST-18 |
| P1-IM-007 | P0 | Pet | P1-07 Home Screen -> P1-05 Pet List hoặc Pet detail theo implementation | /pets, /pets/list, /pets/:id | CURRENT/REUSE | /pets | Pet provider tests + Home/app shell widget regression | ST-01/ST-02/ST-03/ST-05 |
| P1-IM-008 | P0 | Pet | P1-07 Home Screen -> P1-06 Pet Form | /pets, /pets/create | CURRENT/REUSE | /pets | Pet provider tests + Home/app shell widget regression | ST-01/ST-02/ST-03 |
| P1-IM-009 | P1 | Pet | P1-05 Pet List -> P1-06 Pet Form | /pets/list, /pets/create | CURRENT/REUSE | /pets | Pet provider tests + Home/app shell widget regression | ST-01/ST-02/ST-03 |
| P1-IM-010 | P0 | Pet | P1-06 Pet Form -> P1-05 Pet List / P1-07 Home Screen | /pets/create, /pets/:id, /pets/list | CURRENT/REUSE | /pets | Pet provider tests + Home/app shell widget regression | ST-01/ST-02/ST-03/ST-11/ST-12 |
| P1-IM-011 | P0 | Home/Vet | P1-07 Home Screen -> P1-08 Vet Finder Map hoặc P1-10 Vet Detail | /pets | CURRENT/REUSE | /pets, /vets, /reviews | Pet provider tests + Home/app shell widget regression | ST-02/ST-03/ST-06/ST-23 |
| P1-IM-012 | P0 | Vet | P1-08 Vet Finder Map -> P1-09 Vet List hoặc P1-10 Vet Detail | /vets/:id | CURRENT/REUSE | /vets, /reviews | Vet route tests + Vet map/list/detail widget regression | ST-02/ST-03/ST-06/ST-23 |
| P1-IM-013 | P0 | Vet | P1-09 Vet List -> P1-10 Vet Detail | /vets/:id | CURRENT/REUSE | /vets, /reviews | Vet route tests + Vet map/list/detail widget regression | ST-01/ST-02/ST-03/ST-06 |
| P1-IM-014 | P1 | Vet | P1-10 Vet Detail -> Native phone dialer | /vets/:id | CURRENT/REUSE | /vets, /reviews | Vet route tests + Vet map/list/detail widget regression | ST-06/ST-23 |
| P1-IM-015 | P1 | Vet | P1-10 Vet Detail -> Native map/navigation | /vets/:id | CURRENT/REUSE | /vets, /reviews | Vet route tests + Vet map/list/detail widget regression | ST-06/ST-23 |
| P1-IM-016 | P1 | Vet | P1-10 Vet Detail -> P1-11 Write Review | /vets/:id | CURRENT/REUSE | /vets, /reviews | Vet route tests + Vet map/list/detail widget regression | ST-01/ST-02/ST-03/ST-12 |
| P1-IM-017 | P0 | Health | P1-07 Home Screen -> P1-12 Health Timeline / P1-14 Reminder Calendar | /pets | CURRENT/REUSE | /pets, /health, /reminders | Pet provider tests + Home/app shell widget regression | ST-01/ST-02/ST-03/ST-05 |
| P1-IM-018 | P0 | Health | P1-12 Health Timeline -> P1-13 Add Health Event | /health, /health/events/new | CURRENT/REUSE | /pets, /health, /reminders | Health/reminder provider tests + notification regression | ST-01/ST-02/ST-03 |
| P1-IM-019 | P0 | Health | P1-13 Add Health Event -> P1-12 Health Timeline / P1-14 Reminder Calendar | /health/events/new, /health | CURRENT/REUSE | /health, /reminders | Health/reminder provider tests + notification regression | ST-01/ST-02/ST-03/ST-11/ST-12 |
| P1-IM-020 | P1 | Notification | Header bell / push -> P1-15 Notification Center | /notifications | CURRENT/REUSE | /notifications | Add focused widget/integration regression from Impact_Matrix | ST-01/ST-02/ST-03/ST-05 |
| P1-IM-021 | P0 | Notification | P1-15 Notification Center -> Target screen theo notification type | /notifications | CURRENT/REUSE | /notifications | Add focused widget/integration regression from Impact_Matrix | ST-01/ST-02/ST-03/ST-05 |
| P1-IM-022 | P1 | Profile | Bottom nav Profile -> P1-16 Profile | /profile | CURRENT/REUSE | Không phát sinh API mới trong contract hiện tại | Profile widget regression + auth session smoke | ST-01/ST-02/ST-03 |

## Phase 2 route/API/test mapping

| Impact ID | Priority | Module | Flow | Route | Route status | API/data contract | Test target | Fallback/state |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P2-IM-001 | P0 | Rescue | Bottom nav Rescue -> P2-01 Rescue Home | /rescue | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-05/ST-23 |
| P2-IM-002 | P0 | Rescue | P2-01 Rescue Home -> P2-02 Create Lost Alert | /rescue/create | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03 |
| P2-IM-003 | P0 | Rescue | P2-01 Rescue Home -> P2-04 Case Detail | /rescue/:caseId | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-05 |
| P2-IM-004 | P0 | Rescue | P2-01 Rescue Home -> P2-05 Rescue Map | /rescue/map | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-02/ST-03/ST-23 |
| P2-IM-005 | P1 | Rescue | P2-02 Create Lost Alert -> System media picker | /rescue/create | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-02/ST-03/ST-19/ST-20 |
| P2-IM-006 | P0 | Rescue | P2-02 Create Lost Alert -> Map picker / location selector | /rescue/create | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-02/ST-03/ST-23 |
| P2-IM-007 | P0 | Rescue | P2-02 Create Lost Alert -> P2-03 Lost Info Form | /rescue/create/details | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-11/ST-12 |
| P2-IM-008 | P0 | Rescue | P2-03 Lost Info Form -> P2-04 Case Detail / P2-01 Rescue Home | /rescue/create/details | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-11/ST-12 |
| P2-IM-009 | P0 | Rescue | P2-04 Case Detail -> P2-06 Case Comment | /rescue/:caseId/comment | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-18/ST-21 |
| P2-IM-010 | P0 | Rescue | P2-04 Case Detail -> P2-07 Case Status Update | /rescue/:caseId/status | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-21 |
| P2-IM-011 | P0 | Rescue | P2-06 Case Comment -> P2-08 Case Discussion hoặc ở lại P2-06 | /rescue/:caseId/comment | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-18/ST-19/ST-20 |
| P2-IM-012 | P0 | Rescue | P2-07 Case Status Update -> ST-22 Status Update Success / P2-04 Case Detail | /rescue/:caseId/status | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-21/ST-22 |
| P2-IM-013 | P0 | Rescue | P2-05 Rescue Map -> P2-04 Case Detail | /rescue/map | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-23 |
| P2-IM-014 | P1 | Rescue | P2-05 Rescue Map -> P2-05 Rescue Map | /rescue/map | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-02/ST-03/ST-05/ST-23 |
| P2-IM-015 | P1 | Rescue | P2-08 Case Discussion -> P2-08 Case Discussion | /rescue/:caseId/comment | PLANNED_BLOCKED_BACKEND | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-18/ST-19/ST-20 |
| P2-IM-016 | P0 | Adoption | Bottom nav/adoption entry -> P2-09 Adoption Swipe Deck | /adoption | PLANNED_BLOCKED_BACKEND | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-05 |
| P2-IM-017 | P1 | Adoption | P2-09 Adoption Swipe Deck -> P2-09 Adoption Swipe Deck next card | /adoption | PLANNED_BLOCKED_BACKEND | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-05 |
| P2-IM-018 | P0 | Adoption | P2-09 Adoption Swipe Deck -> P2-11 Adoption Request Form hoặc P2-10 Adoption Profile theo flow | /adoption/:petId/request | PLANNED_BLOCKED_BACKEND | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03 |
| P2-IM-019 | P0 | Adoption | P2-10 Adoption Profile -> P2-11 Adoption Request Form | /adoption/:petId/request | PLANNED_BLOCKED_BACKEND | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-14 |
| P2-IM-020 | P0 | Adoption | P2-11 Adoption Request Form -> ST-14 Adoption Request Submitted / P2-12 Shelter Chat | /adoption/:petId/request -> /adoption/chat/:threadId | PLANNED_BLOCKED_BACKEND | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-11/ST-12/ST-14 |
| P2-IM-021 | P1 | Adoption | P2-12 Shelter Chat -> P2-12 Shelter Chat | /adoption/chat/:threadId | PLANNED_BLOCKED_BACKEND | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-18/ST-19/ST-20 |
| P2-IM-022 | P1 | Health | Health tab / Home entry -> P2-13 Health Hub | /health/knowledge | PLANNED_NAV_ONLY | /health, /vets | Pet provider tests + Home/app shell widget regression | ST-01/ST-02/ST-03/ST-05 |
| P2-IM-023 | P1 | Health | P2-13 Health Hub -> P1-08 Vet Map hoặc P1-10 Vet Detail | /health/knowledge | PLANNED_NAV_ONLY | MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events | Vet route tests + Vet map/list/detail widget regression | ST-02/ST-03/ST-06/ST-23 |
| P2-IM-024 | P1 | Settings | P2-16 Profile Controls -> P2-14 Notification Preferences | /profile/notifications | PLANNED_BLOCKED_BACKEND | MISSING: notification_preferences | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03 |
| P2-IM-025 | P1 | Settings | P2-14 Notification Preferences -> P2-16 Profile Controls hoặc toast success | /profile/notifications | PLANNED_BLOCKED_BACKEND | MISSING: notification_preferences | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-11/ST-12 |
| P2-IM-026 | P0 | Privacy | P2-16 Profile Controls -> P2-15 Privacy Defaults | /profile/privacy | PLANNED_BLOCKED_BACKEND | MISSING: privacy_preferences | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03 |
| P2-IM-027 | P0 | Privacy | P2-15 Privacy Defaults -> P2-16 Profile Controls hoặc toast success | /profile/privacy | PLANNED_BLOCKED_BACKEND | MISSING: privacy_preferences | Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt | ST-01/ST-02/ST-03/ST-11/ST-12 |
| P2-IM-028 | P2 | Profile | P2-16 Profile Controls -> Account/security/shelter subflow | /profile | CURRENT/REUSE | MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat | Profile widget regression + auth session smoke | ST-01/ST-02/ST-03/ST-12 |
