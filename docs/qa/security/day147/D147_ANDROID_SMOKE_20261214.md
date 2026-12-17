# D147: thử APK Android đã ký (14/12/2026)

Kết quả: PASS trên máy ảo `PawMate_API_35` (Android 15). Chưa thử trên điện thoại thật.

| Bước | Kết quả |
|---|---|
| Cài đè APK từ `651a809` lên bản 10/12 | Cài được, mở vào màn đăng nhập, không crash |
| Cờ gói | Không DEBUGGABLE, không ALLOW_BACKUP; `run-as` bị từ chối |
| Đăng nhập email giả khi server thức | App báo sai email hoặc mật khẩu sau khoảng 3-5 giây |
| Đăng nhập email giả khi server ngủ, APK `651a809` | LỖI: app bỏ cuộc trước khi server trả lời (giới hạn 10 giây) |
| Cùng bước, APK của PR #47 | Đạt: app chờ 20-22 giây rồi nhận đúng câu trả lời của server |
| Email, mật khẩu giả trong logcat | 0 dòng |

Ảnh theo thời gian của lượt server ngủ: `android_cold_start_login.png`.

- APK PR #47 đã thử: SHA-256 `eb304b3cc0b4d4263ea37a1ddd5b0af0c607b545ad845cffb60f7f3f827c8b17`.
- APK build từ `aedc46d`: SHA-256 `3bf8584a58b365f134225bc96466356272de49dc5d015b37032bef25ad0c6316`. Mã nguồn của hai bản giống hệt (`git diff` rỗng) nhưng mã băm khác; chính file này chưa được cài thử.
- Chưa thử: đăng nhập thành công và các màn sau đăng nhập.
- Ghi nhận: thông báo lỗi từ server thiếu dấu tiếng Việt ("Email hoac mat khau khong dung.").
