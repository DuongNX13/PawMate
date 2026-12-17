# Day 59 migration review

## Scope

Migration tạo hai bảng 1:1 theo `users.id`: `notification_preferences` và
`privacy_defaults`, thêm check constraints, `updated_at` trigger và
deny-by-default RLS. Không drop/rename/copy lại dữ liệu hiện hữu.

## Risk review

| Hạng mục | Mức | Kết luận |
|---|---|---|
| Lock/downtime | Low | `CREATE TABLE` nhỏ, có `lock_timeout=5s`; không lock bảng dữ liệu lớn để backfill. |
| Data loss | Low | Patch additive; rollback fail-closed và không tự chạy. |
| Backfill | Low | Seed chỉ `ON CONFLICT DO NOTHING`, chạy riêng sau patch; GET cũng lazy-create. |
| Tenant isolation | High mitigated | FK theo user, RLS bật không có policy mặc định; backend dùng service role/Prisma server boundary. |
| Optimistic update | Low | `UPDATE ... WHERE user_id AND version`, chỉ thành công đúng một row rồi tăng version. |
| Rollback | Controlled | `day59_preferences_privacy_rollback.sql` bắt buộc `pawmate.allow_destructive_rollback=on`; cần backup/owner xác nhận. |

## Deploy order

1. Chạy preflight trên đúng database, dừng nếu phát hiện partial objects.
2. Chạy patch, postflight; sau đó seed development/test nếu cần.
3. Generate Prisma client và deploy backend route/service.
4. Mở mobile provider; UI chỉ đọc/ghi qua provider, không gọi bảng trực tiếp.
5. Nếu rollback, tắt consumer trước, export hai bảng, rồi mới chạy rollback
   có explicit setting.

## Required checks

- `day59_preferences_privacy_preflight.sql`
- `day59_preferences_privacy_patch.sql`
- `day59_preferences_privacy_postflight.sql`
- `day59_preferences_privacy_seed.sql`
- `day59_preferences_privacy_rollback.sql`
- Backend Prisma validate/build/lint và preference repository tests
- Supabase/cloud postflight khi có quyền DDL; Windows local PostgreSQL hiện
  không chạy (localhost:5432 không có listener).
