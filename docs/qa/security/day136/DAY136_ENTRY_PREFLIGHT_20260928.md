# Day 136 — Entry preflight và least-privilege migration pack

## Kết quả hiện tại

Day 136 **chưa PASS và chưa mở thực thi cloud**. Preflight và rollback pack
read-only đã hoàn thành đến ranh giới cần quyền thay đổi Supabase với trạng thái
`READY_REQUIRES_AUTHORIZATION_AND_ACTION_CONFIRMATION`.

- Dependency Day 135: `PASS`, gate SHA-256
  `d45ff10304a50f3fc8841bb9fc16607e5b8cd9cf3f19fd71bda160a6b2a5b3be`.
- Target read-only đã xác minh: Supabase project `qeoowayxfqyhfcgnrfnv`, project
  phát triển prelaunch; không xuất application row hoặc secret.
- Cloud mutation đã thực hiện: **0**.
- Day 137 vẫn đóng.

## Rollback pack live đã khóa

Rollback generator đã chạy read-only trên đúng project và session database
`postgres` lúc `2026-09-28T17:32:27.804272+07:00`. Output đầy đủ được giữ tại
`output-evidence/security/day136/cloud-preflight-20260928-r1/day136-cloud-rollback-pack.json`:

- 44.556 bytes; SHA-256
  `4a6a2ed189faeaf6ab53e05cfba70030bce87bbe93bcf4ba3100bef5a6529bec`.
- Baseline fingerprint
  `a5676147f935fe90657a5cf7c2e206ab`.
- Baseline gồm 9 default-ACL row, 70 table-grant row, 18 function-grant row và
  3 sequence-grant row.
- Rollback SQL dài 31.870 ký tự và có marker
  `DAY136_CLOUD_ROLLBACK_PASS`.
- Byte stream được khôi phục nguyên vẹn từ tool evidence đã ghi; metadata capture
  ở `output-evidence/security/day136/cloud-preflight-20260928-r1/rollback-pack-capture.json`.

Việc capture không chạy forward patch, không đổi role/grant/policy/default ACL và
không đọc application row hoặc secret.

## Live metadata đã xác minh

Read-only queries trong Supabase SQL Editor cho thấy:

- 28 bảng ứng dụng trong `public`; cả 28 bật RLS, không bảng nào FORCE RLS; không
  có view ứng dụng.
- Sáu policy `SELECT` trong `public`; không có Storage policy.
- Bảy bucket: năm private và hai public (`rescue-media-public`, `review-photos`).
- Năm function ứng dụng; `rls_auto_enable` là `SECURITY DEFINER` với
  `search_path=pg_catalog`.
- Toàn bộ 28 bảng do role `postgres` sở hữu.
- `pawmate_scheduler` là LOGIN role không superuser/createdb/createrole/
  replication/bypass-RLS, nhưng đang có direct grants vượt quá job thực tế:
  đọc `pets/users` và insert `reminders`.
- Default ACL trong `public` vẫn cấp quyền rộng cho `anon`, `authenticated` và
  `service_role` trên object mới của `postgres`/`supabase_admin`.

Chi tiết máy đọc được nằm trong
`output-evidence/security/day136/entry-preflight-20260928-r1/live-metadata-summary.json`.

## Migration pack đã chuẩn bị

1. `backend/prisma/sql/day136_least_privilege_patch.sql`
   - tạo `pawmate_runtime` và group role `pawmate_reminder_worker`;
   - giữ password runtime bên ngoài migration;
   - gỡ direct app-table grants của Supabase client roles;
   - cấp runtime DML trên 28 bảng, không DDL/TRUNCATE/admin;
   - giới hạn worker vào `reminders` và `notifications`;
   - gỡ direct EXECUTE app function và thu hẹp app sequence/default ACL.
2. `backend/prisma/sql/day136_least_privilege_postflight.sql`
   - fail nếu role có quyền admin/bypass, client direct grant còn sót, runtime
     thiếu DML/có TRUNCATE, worker đi quá scope hoặc policy runtime thiếu.
3. `scripts/qa/day136/day136-generate-cloud-rollback.sql`
   - truy vấn read-only phải chạy trước forward migration;
   - trả về baseline fingerprint và rollback SQL chính xác cho grants, function,
     sequence, default ACL, policy và hai role mới.

Source fingerprint hiện tại:
`d5b3a3b1e941253973efacf884561828cbc07c982dcfcce5ba0ffa496bab2371`.

## Clone drill và counterfactual

Lượt `local-20260928-r7` trên PostgreSQL tạm do lane sở hữu đã PASS:

- Counterfactual đỏ: `anon` đọc trực tiếp bảng ứng dụng trước patch.
- Green: `anon`, `authenticated`, `service_role` bị từ chối trực tiếp sau patch.
- Runtime DML thành công; DDL và TRUNCATE bị từ chối.
- Worker xử lý reminder/notification thành công; đọc users và DELETE bị từ chối.
- Forward/postflight PASS.
- Rollback khớp fingerprint data
  `75a8ca5bb72f2535f8820f21d8584d68` và grant
  `f5895faf637d9e5c19086bac5dcd1580`; role mới được xóa; process/port/data tạm
  được cleanup.

Hai lượt `r8/r9` được giữ nguyên là first-failure. PostgreSQL đã start nhưng
PowerShell `Start-Process` trả `ExitCode=null`; lane fail-closed trước migration.
Sau một correction lỗi lặp lại nên nhánh retry bị dừng. Cleanup recovery chứng
minh không còn listener, process hoặc data directory của hai lượt. Hai lượt này
không được tính vào acceptance.

## Điều kiện còn thiếu trước khi bấm Run cloud

1. Người dùng cho phép cụ thể việc thay đổi role/grant/RLS/default ACL trên đúng
   project `qeoowayxfqyhfcgnrfnv`.
2. Ngay trước forward mutation trong SQL Editor, yêu cầu action-time confirmation
   vì đây là thay đổi quyền truy cập cloud.
3. Sau migration, đọc lại metadata và dùng credential không-admin để chứng minh
   runtime/worker allow/deny; không dùng `postgres` hoặc `service_role` bypass để
   ký RLS PASS.
4. Có quyền riêng và fixture quota cho Storage probes ngoài phạm vi
   adoption-chat của Day 132.
5. Provision credential và rotate deployment/GitHub secret trước khi tuyên bố
   backend/worker thực sự chạy bằng role mới.

Nếu một trong các điều kiện trên thiếu, Day 136 giữ `PENDING_AUTHORIZATION` hoặc
`BLOCKED`; tuyệt đối không suy diễn PASS từ clone drill.
