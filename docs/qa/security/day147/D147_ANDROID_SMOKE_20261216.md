# D147: thử APK Android do CI ký, bản chốt `580e349` (16/12/2026)

Kết quả: PASS trên máy ảo `PawMate_API_35` (Android 15) cho các bước không cần tài khoản. Chưa thử trên điện thoại thật.

- File: artifact `d144-app-release-apk` của run 49756238642. SHA-256 `998ac432119c5ecbf1d6a4da6e2d16d14bfa5c8d5e76288e278189853bbd7a4b`, trùng bằng chứng D144 và trùng file đã cài trên máy ảo.
- Chứng chỉ ký: `CN=PawMate, O=PawMate, C=VN`, SHA-256 `c9d17595db51136a75fe3f148053b93a2413e14c1b5e0daaf41b50dd523adb3e`.

| Bước | Kết quả |
|---|---|
| Cài mới và mở 5 lần | Không crash, 1.638-2.326 ms mỗi lần |
| Cờ gói | Không DEBUGGABLE, không ALLOW_BACKUP; `run-as` bị từ chối |
| Đăng nhập bằng email không có thật | Báo sai email hoặc mật khẩu sau 2,1 giây |
| Quên mật khẩu, email không có thật | Câu trả lời chung, không lộ tài khoản có tồn tại hay không |
| Đặt lại bằng mã sai | Báo "Mã sai hoặc đã hết hạn", giữ nguyên dữ liệu đã nhập |
| Mở màn đăng ký | Đủ ô nhập; không gửi đăng ký |
| Email, mật khẩu thử trong logcat | 0 dòng |

- Chưa thử: đăng ký, đăng nhập thành công, đặt lại mật khẩu thành công, các màn sau đăng nhập, điện thoại thật.
- Ghi nhận: thông báo lỗi đăng nhập từ server vẫn thiếu dấu ("Email hoac mat khau khong dung.").
