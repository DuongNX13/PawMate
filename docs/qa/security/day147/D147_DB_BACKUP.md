# Backup DB và ảnh production (D147)

Sáu giờ một lần, workflow `DB Backup` xuất DB production, mã hóa rồi lưu vào repo riêng tư `DuongNX13/pawmate-db-backup`. Mục tiêu là RPO 24 giờ của DEC-06, vì Supabase Free không có backup tự động. Không dùng Cloudflare R2 vì R2 đòi thẻ thanh toán.

## Cách hoạt động
- Nội dung: schema `public` (trừ `spatial_ref_sys` do PostGIS tự tạo), cấu trúc và dữ liệu của `auth.users`, `auth.identities`.
- Lịch 6 giờ thay vì mỗi ngày: GitHub hay chạy job theo lịch trễ nhiều giờ. Job `Data Retention` hằng ngày từng có hai lần chạy cách nhau hơn 29 giờ (tháng 12/2026), vượt RPO 24 giờ.
- Mỗi bản là một branch `backup/<giờ UTC>`. Bản quá 30 ngày tự xóa, luôn giữ ít nhất 7 bản mới nhất.
- Sau khi lưu, workflow khôi phục `public` và tài khoản đăng nhập vào Postgres tạm. Khôi phục lỗi thì run báo đỏ.
- Log công khai nên không in dữ liệu, dung lượng hay chuỗi kết nối.

## Ảnh trong Supabase Storage
- Cùng workflow, script `scripts/ops/storage_backup.py`. Lưu mọi bucket vào branch `photos/<giờ UTC>-<mã nội dung>`, cùng khóa mã hóa với DB.
- Không có ảnh nào đổi thì không tạo bản mới. Một bản bị xóa khi đã lỗi thời quá 30 ngày, nên ảnh người dùng đã xóa còn trong backup khoảng 30 ngày. Bản mới nhất luôn được giữ.
- Giới hạn tổng 95 MB. Vượt mức thì run báo đỏ và phải chuyển sang kho lưu trữ khác.
- Khôi phục: tải branch, giải mã bằng `age`, giải nén `photos.tar`, đặt `STORAGE_URL` và `STORAGE_KEY` của project đích, rồi chạy `python scripts/ops/storage_backup.py restore <thư mục>`.
- Lần chạy thật đầu tiên 14/12/2026: 1 ảnh, 7 bucket, giải mã và so checksum đạt (https://github.com/DuongNX13/PawMate/actions/runs/49236135902).

## Không có trong backup
- Schema `pawmate_migration_backups`, cấu hình Supabase và các secret.
- Phiên đăng nhập đang mở (`auth.sessions`): sau khôi phục, người dùng phải đăng nhập lại.

## Khôi phục sang project Supabase mới
1. Tải branch backup mới nhất, giải mã bằng `age`, giải nén `backup.tar`.
2. Bật extension `postgis` ở schema `public`, tạo ba role `pawmate_runtime`, `pawmate_reminder_worker` và `pawmate_scheduler`. Thiếu role thứ ba thì file ở bước 4 dừng ngay.
3. `pg_restore` file `public.dump`, rồi `auth.dump` (chỉ dữ liệu, vì project mới đã có sẵn cấu trúc `auth`).
4. Cấp lại quyền. File dump không chứa quyền (`--no-privileges`), nên bỏ bước này thì backend báo `permission denied for table users`. Trong một project Supabase mới, `anon`, `authenticated` và `service_role` còn được cấp quyền mặc định trên bảng mới; bước này gỡ các quyền đó.
   - Chạy `backend/prisma/sql/day136_least_privilege_patch.sql`, phải thấy `DAY136_LEAST_PRIVILEGE_PATCH_PASS`.
   - File trên không cấp quyền cho hai bảng ra đời sau nó, nên chạy thêm:
     ```sql
     GRANT SELECT, INSERT, UPDATE ON TABLE public.content_reports TO pawmate_runtime;
     GRANT SELECT, INSERT, DELETE ON TABLE public.user_blocks TO pawmate_runtime;
     ```
5. Kiểm bằng role `pawmate_runtime`, không dùng `postgres`: `select count(*) from users;` phải trả về số dòng.

Đã thử nạp cấu trúc `public` rồi chạy bước 4 và 5 ngày 28/12/2026 trên Postgres 17 tạm, không có dữ liệu: quyền, RLS và số policy giống bản gốc. Bảng mới có câu `GRANT` riêng trong file patch thì thêm câu đó vào bước 4.

Không nạp `auth-schema.dump` vào Supabase; file này chỉ để kiểm thử và đối chiếu. Self-test trên CI chạy bước nạp `auth.dump` với dịch vụ đăng nhập thật của Supabase: tài khoản khôi phục đăng nhập được bằng mật khẩu cũ. Chưa diễn tập trên một project Supabase thật.

## Khóa giải mã
Khóa bí mật nằm ở `pawmate-backup-age.txt` trong thư mục người dùng trên máy chủ repo. Phải có thêm một bản trong password manager. **Mất khóa thì không đọc được bản backup nào.** Không commit, không gửi qua chat.

## Cấu hình GitHub (environment `ops-scheduled`)
- Secrets: `PAWMATE_BACKUP_DEPLOY_KEY` (chỉ ghi vào repo backup), `PAWMATE_RETENTION_DATABASE_URL` (dùng chung; đặt `PAWMATE_BACKUP_DATABASE_URL` nếu muốn tách).
- `PAWMATE_STORAGE_BACKUP_KEY`: secret key của Supabase, có toàn quyền trên project. Script chỉ dùng để đọc Storage. Khi đổi key trên Supabase phải cập nhật cả ở đây.
- Variables: `PAWMATE_STORAGE_URL`, `PAWMATE_BACKUP_REMOTE`, `PAWMATE_BACKUP_AGE_RECIPIENT` (khóa công khai, loại X25519 vì `age` 1.1.1 trên runner không đọc được khóa `age1pq1...`).

## Kiểm một bản backup bằng tay
Cần Docker, `age` và quyền đọc repo backup. Lệnh in số dòng từng bảng:
```bash
scripts/ops/db-restore-verify.sh ~/pawmate-backup-age.txt
```

## Lần chạy thật đầu tiên
14/12/2026, run https://github.com/DuongNX13/PawMate/actions/runs/49209156055: 28 bảng `public` và 2 bảng `auth`, khôi phục đủ 28 bảng.

Lần chạy có kiểm tài khoản đăng nhập: https://github.com/DuongNX13/PawMate/actions/runs/49227350043.
