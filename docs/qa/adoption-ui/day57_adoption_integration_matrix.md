# Day 57 — Adoption Integration Matrix

Trạng thái: `24/24 PASS`.

| ID | Integration oracle | Evidence | Status |
| --- | --- | --- | --- |
| D57-DECK-01 | Swipe trái giữ undo window và chỉ commit khi hết hạn | mobile full/focused | PASS |
| D57-DECK-02 | Like mở đúng profile, không tạo decision lặp | mobile full/focused | PASS |
| D57-DECK-03 | Nearby failure giữ curated deck, không stale location | mobile full/focused | PASS |
| D57-DECK-04 | Empty/error/exhausted/media fallback không dựng dữ liệu | mobile full/golden | PASS |
| D57-REQ-01 | Validation và consent chặn payload thiếu | mobile/backend | PASS |
| D57-REQ-02 | Draft scope theo user/listing và sống qua failure | mobile focused | PASS |
| D57-REQ-03 | Owner/unavailable bị khóa cả UI và API | mobile/backend | PASS |
| D57-REQ-04 | Retry submit giữ stable idempotency key | mobile/backend | PASS |
| D57-REQ-05 | Success xóa draft và mở đúng threadId | mobile/backend | PASS |
| D57-REQ-06 | Duplicate request không tạo side effect mới | backend stateful | PASS |
| D57-CHAT-01 | Adopter/shelter participant đọc đúng role | backend stateful | PASS |
| D57-CHAT-02 | Nonparticipant/unknown thread cùng fail closed | backend stateful | PASS |
| D57-CHAT-03 | Reverse pagination được merge oldest→newest, không lặp | mobile/backend | PASS |
| D57-CHAT-04 | Message mới tăng unread đúng participant | backend stateful | PASS |
| D57-CHAT-05 | Read cursor tăng đơn điệu và unread về 0 | backend stateful | PASS |
| D57-CHAT-06 | Send retry không lặp message/outbox | mobile/backend | PASS |
| D57-CHAT-07 | Upload/send failure giữ composer/media draft | mobile focused | PASS |
| D57-CHAT-08 | Closed thread đọc được, composer bị khóa | mobile/backend | PASS |
| D57-XFLOW-01 | Request success không giữ request state stale | mobile/backend | PASS |
| D57-XFLOW-02 | Read success không giữ unread state stale | mobile/backend | PASS |
| D57-XFLOW-03 | Home `NHẬN NUÔI`/`Xem thêm` vẫn mở Adoption | pet navigation | PASS |
| D57-XFLOW-04 | Profile và Notification không regress route/state | focused cross-impact | PASS |
| D57-XFLOW-05 | Auth/deep-link canonical, route lạ fail closed | full mobile/router | PASS |
| D57-XFLOW-06 | P2-09..12 canonical visuals và full regressions PASS | golden/full suites | PASS |

## Evidence denominator

- Full mobile: `612 pass`, `1 intentional baseline skip`, `0 fail`.
- Full backend: `323 pass`, `8 configured PostgreSQL skips`, `0 fail`.
- Focused Adoption backend stateful: `95/95 PASS`.
- Affected cross-impact và visuals: `39/39 PASS`.
- Adoption source/test integrity: `43/43 hash PASS`.
- Flutter analyze: `0 issue`; frozen contract: PASS.

