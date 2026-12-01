# Day 56 — Adoption UI Feature Test Matrix

Trạng thái: `40/40 PASS`.

Oracle: SRS Phase 2 v1.1, roadmap Day 56, frozen API/route-data contract,
observable provider/UI/route state và persisted state của stateful Fastify
harness. Mỗi dòng là một behavior case; không dùng test lân cận thay oracle.

| ID | Behavior/oracle | Layer/evidence | Status |
| --- | --- | --- | --- |
| D56-DECK-01 | Deck chỉ tải candidate hợp lệ, không tự xin location | mobile provider | PASS |
| D56-DECK-02 | Cursor opaque, load-more dedupe và giữ thứ tự | mobile provider | PASS |
| D56-DECK-03 | Swipe trái nằm trong undo window, chưa POST skip | mobile provider/widget | PASS |
| D56-DECK-04 | Hết undo window POST skip đúng một lần | mobile provider | PASS |
| D56-DECK-05 | Retry skip dùng lại idempotency key | mobile provider | PASS |
| D56-DECK-06 | Swipe phải like rồi mở đúng listing profile | mobile provider/widget | PASS |
| D56-DECK-07 | Nearby chỉ gửi tọa độ sau explicit opt-in; failure giữ curated deck | mobile provider | PASS |
| D56-DECK-08 | Loading/error/empty/exhausted/stale/filter/reduced-motion không kẹt | mobile widget | PASS |
| D56-PROFILE-01 | Detail dùng canonical listingId và fail-closed permission | mobile API/model | PASS |
| D56-PROFILE-02 | Badge xác minh chỉ render từ response | mobile widget | PASS |
| D56-PROFILE-03 | Owner/unavailable/deleted không thể gửi request | mobile widget | PASS |
| D56-PROFILE-04 | Save local serialize; write failure rollback | mobile provider/widget | PASS |
| D56-PROFILE-05 | Native share serialize và iPad anchor hợp lệ | mobile service/widget | PASS |
| D56-PROFILE-06 | Missing media trung thực, không dựng ảnh/presence giả | mobile widget/golden | PASS |
| D56-REQ-01 | Form bắt buộc living condition/experience/care plan/consent | mobile model/widget | PASS |
| D56-REQ-02 | Draft chỉ scope theo user + listing | local persistence | PASS |
| D56-REQ-03 | Owner/unavailable state khóa submit ở UI và API | mobile widget/backend | PASS |
| D56-REQ-04 | Submit gửi đúng payload và stable idempotency header | mobile API | PASS |
| D56-REQ-05 | Duplicate active request trả conflict, không tạo side effect | backend stateful | PASS |
| D56-REQ-06 | Network/offline failure giữ draft và key để retry | mobile provider | PASS |
| D56-REQ-07 | Success xóa draft và handoff đúng threadId | mobile provider/widget | PASS |
| D56-REQ-08 | Request/thread/participants/outbox tạo nguyên tử | backend repository/E2E | PASS |
| D56-CHAT-01 | Chỉ adopter/shelter participant đọc thread | backend route/E2E | PASS |
| D56-CHAT-02 | Nonparticipant và unknown thread cùng public 404 | backend route/E2E | PASS |
| D56-CHAT-03 | Reverse pagination nhưng UI order oldest→newest và dedupe | mobile/backend | PASS |
| D56-CHAT-04 | Unread/read cursor tăng đơn điệu | mobile/backend | PASS |
| D56-CHAT-05 | Body 1..1000, media tối đa 5 và MIME/size hợp lệ | mobile/backend | PASS |
| D56-CHAT-06 | Upload ticket/complete/claim đúng owner và purpose | mobile API/backend | PASS |
| D56-CHAT-07 | Upload/send lỗi giữ composer và media draft | mobile provider/widget | PASS |
| D56-CHAT-08 | Retry send dùng lại key, không lặp message/outbox | mobile/backend | PASS |
| D56-CHAT-09 | Closed thread đọc được nhưng composer bị khóa | mobile/backend | PASS |
| D56-CHAT-10 | Composer theo safe-area/IME, scale 2.0 không overflow | mobile widget | PASS |
| D56-ROLE-01 | Adopter và shelter nhận đúng participantRole | mobile/backend | PASS |
| D56-ROLE-02 | Nonparticipant không suy luận được thread existence | backend E2E | PASS |
| D56-ROLE-03 | Event không chứa form riêng tư hoặc message body | backend event assertion | PASS |
| D56-ROLE-04 | Auth deep-link giữ canonical returnTo, route lạ fail closed | production router | PASS |
| D56-XFLOW-01 | Home teaser `NHẬN NUÔI`/`Xem thêm` mở `/adoption` | Home widget/router | PASS |
| D56-XFLOW-02 | listing→request→thread→message→read chạy xuyên layer | backend stateful E2E | PASS |
| D56-XFLOW-03 | Adoption request/chat event invalidates notification surface | frozen contract/event | PASS |
| D56-XFLOW-04 | Bốn màn canonical golden 390 và viewport matrix không lệch | mobile golden/widget | PASS |

## Evidence

- Mobile feature/cross-impact/router/golden: `215/215 PASS` —
  `output-evidence/day56/logs/mobile-feature-suite.log`.
- Backend API/multi-role/stateful: `95/95 PASS` —
  `output-evidence/day56/logs/backend-adoption-feature-suite.log`.
- Mobile Adoption lines: `2179/2303 = 94.62%`.
- Backend Adoption/Chat: lines `495/569 = 86.99%`, functions
  `125/128 = 97.66%`, branches `297/436 = 68.12%`.

## Scope note

Notification consumer/push delivery chưa thuộc frozen Day 50–51 contract.
Day 56 xác minh privacy-safe outbox event và notification invalidation, không
claim user-visible push delivery.
