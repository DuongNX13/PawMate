# Day 51 Adoption chat migration review

Ngày review: 2026-07-27  
Kết luận: **PASS**

## Migration inventory

- `day51_adoption_chat_preflight.sql`
- `day51_adoption_chat_patch.sql`
- `day51_adoption_chat_monotonic_hardening.sql`
- `day51_adoption_chat_postflight.sql`
- `day51_adoption_chat_seed.sql`
- `day51_adoption_chat_rollback.sql`

## Safety review

- Preflight fail-closed nếu thiếu Day 50 base tables hoặc phát hiện partial Day
  51 type/table/column.
- Forward patch không `DROP TABLE/TYPE/COLUMN`, không `TRUNCATE`, không
  `DELETE FROM`.
- Existing media CHECK bị replace trong cùng transaction và vẫn giữ toàn bộ
  Rescue semantics; chỉ thêm `adoption_chat_message_id`.
- Participant backfill tạo đúng hai role/thread, có explicit enum cast.
- Composite FK chặn sender ngoài participant; trigger chặn role giả và
  read-sequence regression.
- RLS bật deny-by-default cho participant/message; service role là lane backend
  duy nhất đi qua Prisma.
- Seed có cảnh báo rõ không dùng production.

## Incident trong cloud migration

Lần chạy forward đầu dừng tại participant backfill vì PostgreSQL suy luận hai
literal role trong `UNION ALL` thành `text`. Transaction rollback toàn bộ.
Preflight chạy lại PASS, chứng minh không có partial object. Patch được sửa bằng
cast tường minh sang `"AdoptionChatParticipantRole"` và lần chạy sau PASS.

Self-review sau migration phát hiện race giữa hai mark-read. Fix gồm:

1. conditional `updateMany` theo `last_read_sequence < incomingSequence`;
2. đọc lại state thắng cuộc trước khi tính unread;
3. PostgreSQL trigger chặn direct cursor regression;
4. additive cloud hardening để đưa project đã migrate về đúng contract cuối.

## Deploy order

1. Backup/check project ref.
2. Run preflight.
3. Run forward patch.
4. Với database đã nhận patch trước hardening, run monotonic hardening.
5. Run postflight.
6. Deploy backend code.
7. Run cloud proof; bắt buộc cleanup.
8. Run postflight lần cuối và xác nhận counts bằng 0.

## Rollback

Rollback là destructive và fail-closed:

- bắt buộc explicit `pawmate.allow_destructive_rollback=on`;
- từ chối nếu còn chat message hoặc attached chat media;
- phải export/backup trước khi drop participant/message/type/column;
- restore đúng media lifecycle CHECK cũ.

## Cloud evidence

- Preflight PASS:
  `output-evidence/day51/cloud/day51-supabase-preflight-pass.png`.
- Lần fail an toàn:
  `output-evidence/day51/cloud/day51-supabase-migration-attempt1-enum-cast-fail.png`.
- Forward PASS:
  `output-evidence/day51/cloud/day51-supabase-migration-pass.png`.
- Hardening PASS:
  `output-evidence/day51/cloud/day51-supabase-monotonic-hardening-pass.png`.
- Final cleanup/postflight PASS:
  `output-evidence/day51/cloud/day51-supabase-final-cleanup-postflight-pass.png`.
- REST constraint proof raw:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-175106-ce5f4a27.raw.txt`.

## Residual risk

Tám local PostgreSQL opt-in tests chưa chạy vì local DB lane không sẵn sàng.
Fresh Supabase proof đã quan sát constraint/RLS/cleanup của Day 51, nhưng không
được dùng để đổi nhãn các baseline skip đó.
