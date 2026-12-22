# D147: thử APK Android do CI ký, bản chốt `ff7dbf8` (21/12/2026)

Kết quả: PASS trên máy ảo `sdk_gphone64_x86_64` cho các bước dưới đây. Chưa có bằng chứng máy ghi lại trên điện thoại thật.

- File: artifact `d144-app-release-apk` của run 50786730407. SHA-256 `532371005aecdb446e99788c3e3592202849d0806147a05d2c7682b76001dda5`, trùng bằng chứng D144 và trùng file đã cài trên máy ảo.
- Chứng chỉ ký: `CN=PawMate, O=PawMate, C=VN`, SHA-256 `c9d17595db51136a75fe3f148053b93a2413e14c1b5e0daaf41b50dd523adb3e`, giống bản `580e349`.

| Bước | Kết quả |
|---|---|
| Cài đè lên bản trước, mở 5 lần | Không crash, 769-3.374 ms mỗi lần |
| Phiên đăng nhập sau khi cài đè và mở lại | Vẫn đăng nhập, vào màn thú cưng |
| Cờ gói | Không DEBUGGABLE, không ALLOW_BACKUP; `run-as` bị từ chối |
| Trang production trên Chrome, bấm "Xác thực", app đang tắt | App mở, vào màn thú cưng (link mẫu, không phải link từ email) |
| Lỗi trong logcat | 0 crash, 0 lỗi Flutter |

- Thử trước đó trong ngày, trên bản cũ hơn cùng ngày: đặt lại mật khẩu và đăng nhập đạt trên máy ảo (15:40). Các thay đổi từ `e1faed5` đến `ff7dbf8` chỉ ở `backend/`.
- Không thử lại trên APK này: đăng nhập sai, mã đặt lại sai, màn đăng ký (đã đạt trên `580e349`).
- Điện thoại thật: chủ dự án báo đạt trong chat ngày 21/12/2026; chưa có tên máy, giờ thử hay ảnh chụp.
