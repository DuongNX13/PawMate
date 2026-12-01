# Day 50 Adoption migration review

Ngày: 27-07-2026  
Kết luận: **APPROVE / CLOUD APPLIED**

## Migration inventory

| Artifact | Mục đích | SHA-256 |
|---|---|---|
| `day50_adoption_preflight.sql` | Kiểm tra extension, users, enum, media nền | `A55B2C1D578A08033487A17A0AB5B0F10ECF96C9654EE5969B70676E64BE2C93` |
| `day50_adoption_foundation_patch.sql` | Additive tables, constraints, indexes, RLS | `57ABAA54F39B6A4CD37DBCA2C63080D251272DC116B87D5AC7F8C6F4B84BA172` |
| `day50_adoption_postflight.sql` | Kiểm tra objects, constraints, RLS và counts | `58F1969BBC905EF113D6E2E34298DAD1881166392DCD9AC6031ADAA919E7BF5C` |
| `day50_adoption_rollback.sql` | Rollback fail-closed | `EC61345EA61A6BE99CB1B9228EF6F654E6A6BB3F3A480D641AF1BC7AD8D4E8EE` |
| `day50_adoption_seed.sql` | Fixture dev/test-only | `142B9A0CCDFE74F2DA28CB21D80533BBA60B6CBB80DFEF661CFE688EA7547C3F` |

## Safety review

- Forward patch chỉ thêm enum/table/index/constraint; không drop, rename hoặc
  rewrite dữ liệu hiện có.
- Migration nằm trong một transaction và dùng tên object cố định/idempotent.
- Bốn bảng mới ban đầu rỗng, nên rủi ro lock và backfill thấp.
- Partial unique index khóa một active request cho mỗi adopter/listing.
- Composite foreign key ngăn request gắn sai shelter và thread gắn sai
  participant.
- RLS bật ngay trong migration, không có anon/auth policy. Đây là deny-by-default;
  trusted backend service role là đường truy cập runtime.
- `NOTIFY pgrst, 'reload schema'` làm mới schema cache sau migration.
- Seed ghi rõ dev/test-only và dùng media `verified`; không nới constraint media
  cũ chỉ để fixture pass.

## Deploy order

1. Chụp backup/restore point Supabase.
2. Chạy preflight và yêu cầu verdict PASS.
3. Chạy forward patch.
4. Chạy postflight.
5. Deploy backend đã generate Prisma Client.
6. Chạy cloud API/constraint proof bằng fixture `.local`.
7. Dọn fixture và chạy postflight lần cuối.

Backend trước migration sẽ không biết các route Day 50; backend sau migration
không được deploy nếu postflight fail.

## Rollback

- Rollback là destructive nên mặc định từ chối nếu còn bất kỳ Adoption row.
- Chỉ sau khi export/backup và đặt
  `pawmate.allow_destructive_rollback='on'` trong cùng transaction mới được drop.
- Drop theo thứ tự thread → request → decision → listing.
- Không tự động rollback sau khi có production data; khi đó ưu tiên forward fix.

## Cloud evidence

- Preflight: PASS.
- Forward patch: SQL Editor trả success.
- Postflight sau apply: PASS, bốn bảng có `0` row.
- Cloud proof: listing/request/thread tạo thành công; anon RLS zero row;
  duplicate/self-request/participant mismatch bị chặn.
- Cleanup postflight cuối: `0/0/0/0`,
  `DAY50_ADOPTION_POSTFLIGHT_PASS`.
- Screenshot: `output-evidence/day50/day50-supabase-final-cleanup-postflight-pass.png`
  — 180497 bytes, SHA-256
  `6E74F5AE0A08C0A853B5D428C0161EEDAE522498136FEEF5A6A4BD6BC68BC519`.

## Residual risk

- Chưa có production data/backfill; thống kê index trên volume lớn thuộc
  performance follow-up.
- 8 local PostgreSQL tests là configured skip do môi trường Windows không có
  listener. Fresh cloud proof ở trên kiểm tra trực tiếp các invariant Day 50,
  nhưng không được dùng để đổi nhãn tám test đó thành PASS.

Không có blocker migration mở cho Day 50.
