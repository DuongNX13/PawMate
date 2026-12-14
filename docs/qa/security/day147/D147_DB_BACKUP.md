# Backup DB production (D147)

Mỗi đêm 01:30 giờ Việt Nam, workflow `DB Backup` xuất DB production, mã hóa rồi lưu vào repo riêng tư `DuongNX13/pawmate-db-backup`. Mục tiêu là RPO 24 giờ của DEC-06, vì Supabase Free không có backup tự động. Không dùng Cloudflare R2 vì R2 đòi thẻ thanh toán.

## Cách hoạt động
- Nội dung: schema `public` (trừ `spatial_ref_sys` do PostGIS tự tạo) và dữ liệu `auth.users`, `auth.identities`.
- Mỗi bản là một branch `backup/<giờ UTC>`. Bản quá 30 ngày tự xóa, luôn giữ ít nhất 7 bản mới nhất.
- Sau khi lưu, workflow khôi phục `public` vào Postgres tạm. Khôi phục lỗi thì run báo đỏ.
- Log công khai nên không in dữ liệu, dung lượng hay chuỗi kết nối.

## Không có trong backup
- File ảnh trong Supabase Storage.
- Schema `pawmate_migration_backups`, cấu hình Supabase và các secret.
- Phần `auth` được lưu nhưng chưa có bước khôi phục thử tự động.

## Khóa giải mã
Khóa bí mật nằm ở `pawmate-backup-age.txt` trong thư mục người dùng trên máy chủ repo. Phải có thêm một bản trong password manager. **Mất khóa thì không đọc được bản backup nào.** Không commit, không gửi qua chat.

## Cấu hình GitHub (environment `ops-scheduled`)
- Secrets: `PAWMATE_BACKUP_DEPLOY_KEY` (chỉ ghi vào repo backup), `PAWMATE_RETENTION_DATABASE_URL` (dùng chung; đặt `PAWMATE_BACKUP_DATABASE_URL` nếu muốn tách).
- Variables: `PAWMATE_BACKUP_REMOTE`, `PAWMATE_BACKUP_AGE_RECIPIENT` (khóa công khai, loại X25519 vì `age` 1.1.1 trên runner không đọc được khóa `age1pq1...`).

## Kiểm một bản backup bằng tay
Cần Docker, `age` và quyền đọc repo backup. Lệnh in số dòng từng bảng:
```bash
scripts/ops/db-restore-verify.sh ~/pawmate-backup-age.txt
```

## Lần chạy thật đầu tiên
14/12/2026, run https://github.com/DuongNX13/PawMate/actions/runs/49209156055: 28 bảng `public` và 2 bảng `auth`, khôi phục đủ 28 bảng.
