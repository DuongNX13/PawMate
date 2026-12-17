# Day 55 — Adoption Request và Shelter Chat test matrix

## Phạm vi

| Bề mặt | Case bắt buộc |
| --- | --- |
| P2-11 request | loading; auth; draft restore; required fields; 500/1000-char bounds; consent; unavailable permission; duplicate; submit retry; idempotency; submitted |
| P2-12 chat | loading/error/empty/ready/closed; participant route; context fallback; reverse pagination; order/dedupe; read warning; draft restore; media policy/upload/retry/remove; send retry; unread |
| API | exact four Adoption endpoints; auth/no-store; request/message idempotency; media ticket/PUT/complete; typed error envelope; malformed/offline |
| Router | canonical request/chat route; UUID direct entry; auth `returnTo`; production route construction |
| Responsive/a11y | 360/390/412/430; text scale 1.0/1.3/2.0; IME 280dp; 48dp controls; wrap/no overflow; semantic labels |
| Visual | P2-11 và P2-12 tại 390x844; Chocomint; Be Vietnam Pro; fixed CTA/composer chừa SafeArea |
| Regression | toàn mobile, Day 54 Adoption, router, frozen backend contract, Android debug build |

## Traceability

| ID | Requirement | Test/evidence | Expected |
| --- | --- | --- | --- |
| D55-REQ-01 | Draft theo user + listing | `day55_adoption_request_chat_test.dart` | Không rò draft giữa tài khoản/tin |
| D55-REQ-02 | Retry request không tạo bản ghi trùng | provider + API test | Cùng payload dùng cùng idempotency key |
| D55-REQ-03 | Duplicate active là state riêng | provider test | `ADOPTION_006`, draft giữ lại, key xóa |
| D55-REQ-04 | Permission khóa CTA | widget state test | CTA disabled khi listing không nhận request |
| D55-CHAT-01 | Participant-only route | router + frozen backend contract | Guest/auth guard fail closed |
| D55-CHAT-02 | Message order/pagination | provider test | Dedupe theo ID, cũ → mới |
| D55-CHAT-03 | Draft/media không mất khi lỗi | provider/widget tests | Text/media giữ lại; retry/remove hoạt động |
| D55-CHAT-04 | Read failure không mất nội dung | provider/widget tests | Chỉ hiện warning, message/draft an toàn |
| D55-CHAT-05 | Send retry không duplicate | provider/API tests | Cùng key đến khi payload đổi hoặc success |
| D55-UI-01 | IME/text scale không che/tràn | responsive widget + golden | 0 Flutter overflow |
| D55-CONTRACT-01 | Không đổi backend/schema | contract stability verifier | 15 hash, 7 API, 7 route-data, 4 mobile route PASS |

## Kết quả

- Adoption + Day54/55 golden: `113/113 PASS`.
- Day 55 golden: `2/2 PASS`.
- Router focused: `73/73 PASS`.
- Full mobile: `612 PASS`, `1 intentional skip`, `0 fail`.
- Coverage: global `83.55%`; Adoption `94.62%`; tập file Day 55 `91.96%`.

