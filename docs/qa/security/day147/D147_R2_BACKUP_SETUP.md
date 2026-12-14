# Cài backup DB production sang Cloudflare R2 (D147)

Code đã sẵn trong PR #41 (CI xanh, vòng thử backup → khôi phục đạt). Workflow chạy mỗi đêm 01:30 giờ Việt Nam. Trước khi merge, cần làm 4 bước dưới đây. Không dán giá trị secret nào vào chat.

## 1. Tạo bucket R2
1. Cloudflare dashboard → R2 Object Storage → Create bucket. Tên gợi ý: `pawmate-db-backup`. Location: Asia-Pacific.
2. Bucket → Settings → Object lifecycle rules → Add rule: xóa object sau **30 ngày** (giữ khoảng 30 bản).
3. Không bật Public access.

## 2. Tạo key chỉ ghi
1. R2 → Manage R2 API Tokens → Create API token.
2. Permissions: **Object Read & Write**, chỉ áp dụng cho bucket `pawmate-db-backup`. TTL: để trống hoặc 1 năm.
3. Ghi lại Access Key ID, Secret Access Key và Account ID (hiện trên trang R2). Secret chỉ hiện một lần.

## 3. Tạo cặp khóa mã hóa age
Chạy trên máy bạn:
```powershell
winget install FiloSottile.age
```
```powershell
age-keygen -pq=false -o "$HOME\pawmate-backup-age.txt"
```
- Cần `-pq=false`: `age` 1.1.1 trên runner Ubuntu 24.04 không đọc được khóa hậu lượng tử `age1pq1...`.
- Lệnh in ra dòng `Public key: age1...`. Đó là khóa công khai, dùng ở bước 4.
- File `pawmate-backup-age.txt` là khóa bí mật. Cất vào password manager và một nơi offline. **Mất file này thì mọi bản backup không đọc được.**

## 4. Đưa vào GitHub (environment `ops-scheduled`)
Secrets:
- `PAWMATE_BACKUP_DATABASE_URL`: không bắt buộc. Nếu thiếu, workflow dùng `PAWMATE_RETENTION_DATABASE_URL` đã có.
- `PAWMATE_R2_ACCOUNT_ID`
- `PAWMATE_R2_BACKUP_ACCESS_KEY_ID`
- `PAWMATE_R2_BACKUP_SECRET_ACCESS_KEY`

Variables (không bí mật):
- `PAWMATE_R2_BACKUP_BUCKET` = `pawmate-db-backup`
- `PAWMATE_BACKUP_AGE_RECIPIENT` = khóa `age1...` ở bước 3

Có thể dùng `Copy-EnvSecretToGh.ps1` để chuyển secret mà không hiện giá trị.

## Sau khi xong
Báo "đã cài R2". Claude sẽ merge PR #41, chạy backup thủ công một lần và kiểm object trên R2. Sau đó bạn chạy khôi phục thử trên máy có Docker:
```bash
R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... R2_BUCKET=pawmate-db-backup \
  scripts/ops/db-restore-verify.sh ~/pawmate-backup-age.txt
```
Lệnh in số dòng từng bảng; so với production để xác nhận RPO.
