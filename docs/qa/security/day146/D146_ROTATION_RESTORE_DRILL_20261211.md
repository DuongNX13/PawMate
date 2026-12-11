# D146: diễn tập xoay khóa, khôi phục và sự cố (11/12/2026)

Kết quả: PASS có điều kiện. Diễn tập trên stack dùng xong bỏ đạt 40/40 ngay lần chạy đầu (run 48717220703, PR #38). Chưa PASS đầy đủ vì chưa có kênh cảnh báo thật và chưa thử khôi phục bản backup của nhà cung cấp production.

## Quyết định áp dụng
- DEC-06 (chủ repo, 11/12/2026): RTO 1 giờ, RPO 24 giờ. Ngưỡng ghi vào script trước khi chạy.
- Không staging, không xoay hay khôi phục gì trên production. Mục tiêu: 2 instance backend production-mode dùng chung Postgres + Redis trên GitHub Actions, secret ngẫu nhiên mỗi lần chạy.
- Script `scripts/ops/d146-rotation-restore-drill.sh`, workflow `.github/workflows/d146-rotation-restore-drill.yml`.

## V01 xoay khóa JWT (2 instance)
| Bước | Kết quả |
|---|---|
| Khóa v1: token v1 dùng được ở instance còn lại | 200 |
| Restart lần lượt sang overlap (v2 hiện hành, v1 cũ) | luôn còn 1 instance sẵn sàng |
| Token v1 cũ trong overlap, ở cả 2 instance | 200 |
| Đăng nhập mới | token `kid=access-v2` |
| Refresh token v1 trong overlap | xoay được, cấp lại bằng v2 |
| Restart lần lượt sang chỉ v2 | luôn còn 1 instance sẵn sàng |
| Token v1 sau khi hết overlap, cả 2 instance | 401 |
| Token v2 | 200 |
| Secret v1 trong cấu hình container đang chạy | không còn |

## V02 mất DB và khôi phục
- Backup `pg_dump` 104.819 byte, giữ hash SHA-256 trong evidence. Sau đó xóa hẳn container Postgres và volume: API trả `/ready` 503.
- Khôi phục vào Postgres mới, chạy lại 2 instance.
- Số dòng users/pets/adoption_requests/chat_participants và hash bảng pets khớp trước và sau (`4/2/1/2/602d4745...`).
- Phiên đăng nhập còn dùng được. Pet đã xóa mềm vẫn 404. B vẫn bị chặn ở pet (403) và chat (404) của A; A vẫn đọc chat của mình.

## V03 đo và diễn tập sự cố
| Mục | Đo được | Ngưỡng |
|---|---|---|
| RTO (mất DB đến 2 instance sẵn sàng) | 7 giây | 3.600 giây |
| RPO (lần ghi cuối đến lúc backup) | 6 giây | 86.400 giây |
| Dò mật khẩu 1 tài khoản: quota chặn | sau 3 giây (429) | |
| Chủ tài khoản vẫn dùng được trong lúc bị dò | 200 | |
| Thu hồi: logout thu hồi mọi phiên, token chết ở instance kia | 401, dưới 1 giây | |
| Supabase sập: đăng ký vẫn trả lời | 201 trong 347 ms, không treo, body không lộ stack | |
| Log có sự kiện 429 dạng JSON để dựng cảnh báo | có | |

## V04 dọn dẹp
Không có mật khẩu fixture hay key trong log; không có 5xx ngoài dự kiến; không còn container; file backup đã xóa.

## Chưa đạt hoặc chưa phủ
- **Kênh cảnh báo (chốt 11/12/2026: email Render):** đọc trên dashboard, workspace `aaPawMate` gửi thông báo qua Email, mức "Only failure notifications"; service `pawmate-api` dùng mặc định workspace. Không cần sửa cài đặt. Health check đổi từ `/health` sang `/ready` (chủ repo duyệt 11/12/2026): sửa trên dashboard, Render deploy lại `f077048` lúc 13:53 "Deploy succeeded"; `render.yaml` đồng bộ ở PR #39 (5e7f142). Nay mất DB/Redis làm health check lỗi và sinh email. Chưa diễn tập email thật vì không gây lỗi trên production.
- **Backup production:** chưa xác minh DB production có backup tự động và khôi phục được. RTO 7 giây là của stack nhỏ trên CI, không đại diện thời gian khôi phục production. Cần chủ repo xem gói DB đang dùng có point-in-time recovery hoặc backup hằng ngày (để đạt RPO 24 giờ).
- **Storage riêng tư:** stack trỏ Supabase giả nên chưa khôi phục object ảnh/chat.
- **Trigger SQL patch:** stack dùng `prisma db push`, chưa chạy các file `*_patch.sql`.
- Ghi nhận: khi Supabase sập, đăng ký vẫn tạo tài khoản chưa xác minh (201). Người dùng gửi lại email xác minh được sau khi Supabase hồi phục; không coi là lỗi.

Evidence: artifact `d146-drill-evidence` của run 48717220703 (verdicts, log request không chứa token, log 2 instance, hash backup), lưu 30 ngày.
