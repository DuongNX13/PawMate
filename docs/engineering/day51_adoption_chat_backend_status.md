# Day 51 — Adoption shelter chat backend

Ngày nghiệm thu: 2026-07-27  
Trạng thái: **PASS**

## Phạm vi đã hoàn thành

- Ba API participant-only:
  - `GET /adoption/chat/:threadId`;
  - `POST /adoption/chat/:threadId/messages`;
  - `PUT /adoption/chat/:threadId/read`.
- Persist thread participant, message, media và read/unread trên PostgreSQL.
- Tin nhắn phân trang ngược bằng `sequence_no` đơn điệu; mỗi page trả lại theo
  thứ tự cũ → mới để UI render ổn định.
- `POST message` chạy trong một transaction gồm message, claim media, cập nhật
  thread, outbox notification event và idempotency record.
- Event `adoption.chat_message_created.v1` không chứa nội dung message, tránh đưa
  nội dung riêng tư vào notification payload.
- Non-participant và thread không tồn tại đều trả `ADOPTION_007`/404, không làm
  lộ participant membership.
- Thread đóng vẫn cho đọc/mark-read nhưng từ chối gửi mới bằng
  `ADOPTION_008`/409.

## Ràng buộc dữ liệu

- `adoption_chat_participants` có đúng một `adopter` và một `shelter` theo
  thread; trigger đối chiếu role với participant gốc của request.
- Message có composite foreign key `(thread_id, sender_user_id)` tới participant.
- `last_read_sequence` là cursor bigint đơn điệu. Repository dùng conditional
  update để chống race; PostgreSQL trigger chặn mọi cập nhật lùi cursor.
- Media chỉ được claim khi `verified`, đúng owner, đúng purpose
  `adoption_chat`, chưa gắn entity và chưa xóa; tối đa 5 media/message ở lớp
  service.
- Existing media lifecycle CHECK được mở rộng cho chat, không bị nới lỏng.
- Hai bảng participant/message bật RLS deny-by-default và không tạo public
  policy.

## Supabase cloud

Project ref: `qeoowayxfqyhfcgnrfnv`.

- Preflight: `DAY51_ADOPTION_CHAT_PREFLIGHT_PASS`.
- Forward migration lần đầu tự rollback do literal role trong `UNION ALL` chưa
  cast enum. Không có partial schema; preflight chạy lại vẫn PASS.
- Forward migration sau khi cast tường minh:
  `DAY51_ADOPTION_CHAT_PATCH_PASS`.
- Self-review phát hiện concurrent mark-read có thể lùi cursor; additive
  hardening đã chạy:
  `DAY51_ADOPTION_CHAT_MONOTONIC_HARDENING_PASS`.
- Cloud proof cuối:
  `DAY51_ADOPTION_CHAT_CLOUD_PROOF_PASS`, gồm role guard 400,
  non-participant message 409, duplicate media position 409, read regression
  400 và anonymous RLS read trả 0 row.
- Cleanup chạy trong `finally`; postflight cuối PASS với participant/message/
  attached-media cùng bằng 0.

## Quality gates

| Gate | Kết quả |
|---|---|
| Focused + contract | 6 suites, 55/55 PASS |
| Changed-module coverage | 30/30 PASS; lines 92.07%, statements 91.28%, functions 98.11%, branches 73.15% |
| Complexity | PASS; mọi hàm `<=10` |
| Full backend | 37 suites PASS; 312 PASS, 8 configured PostgreSQL skips, 0 fail |
| Build | PASS |
| Lint | PASS |
| Prisma validate/generate | PASS; Prisma Client 6.19.3 |
| Production dependency audit | PASS; 0 vulnerability |
| Protected paths | PASS với exact Day 51 owner-delta; không rebaseline |

Line coverage vượt gate `>=80%`. Branch coverage được báo đúng là `73.15%`,
không diễn giải thành gate `>=80%`.

## Ngoại lệ và phạm vi kế tiếp

- Tám opt-in localhost PostgreSQL tests vẫn là configured skip của baseline;
  không được báo là observed pass. Day 51 có fresh Supabase migration/constraint
  proof riêng.
- Full dev-only npm audit vẫn là tooling debt; production audit sạch.
- Consumer thực sự gửi push notification không thuộc Day 51; Day 51 chỉ phát
  durable outbox event.
- Mobile chat UI, realtime transport, moderation và delivery receipt không thuộc
  Day 51.

## Quyết định

Day 51 đáp ứng DoD: không lộ participant, message persisted/idempotent, media
atomic, order/read-unread deterministic, notification event durable và cloud
cleanup sạch. Có thể mở Day 52 sau khi người dùng yêu cầu tiếp tục roadmap.
