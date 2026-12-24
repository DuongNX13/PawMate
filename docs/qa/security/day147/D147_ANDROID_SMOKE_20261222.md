# D147: thử APK Android do CI ký, bản chốt `b8808d5` (22/12/2026)

Kết quả: PASS trên máy ảo `emulator-5554` (Android 14). Chưa có bằng chứng máy ghi lại trên điện thoại thật.

- File: artifact `day129-rc` của run 51016676784, nhánh `ci/day129-release-bundle`. Nhánh này chỉ thêm một file workflow; `mobile/` và `backend/` trùng `b8808d5`. SHA-256 `dc872d556e326c4cbed33a4d7cb53af94fc062ffa487f12f8b49270aa12ee398`, trùng file đã cài trên máy ảo.
- Chứng chỉ ký: `CN=PawMate, O=PawMate, C=VN`, SHA-256 `c9d17595db51136a75fe3f148053b93a2413e14c1b5e0daaf41b50dd523adb3e`, giống bản `ff7dbf8`.

| Bước | Kết quả |
|---|---|
| Cài đè lên bản trước, mở 5 lần | Không crash, 821-4.108 ms mỗi lần |
| Phiên đăng nhập sau khi cài đè và mở lại | Vẫn đăng nhập |
| Năm tab, danh sách, chi tiết và bản đồ phòng khám | Mở được; không còn tên, nhãn, ảnh hay điểm phòng khám không có thật |
| Gói | `run-as` bị từ chối (không debug); kiểm D144 trên file này 10/10 |
| Mở link `pawmate://auth/callback` khi app đang tắt | App mở, vào Trang chủ (link mẫu, gọi bằng adb) |
| Lỗi trong logcat | 0 crash, 0 lỗi Flutter |

- Không thử lại trên APK này: đăng ký, đăng nhập, đặt lại mật khẩu, bấm "Xác thực" từ Chrome. Từ `ff7dbf8`, thay đổi trong `mobile/` chỉ ở màn thú y, nhận nuôi và thẻ phòng khám ở Trang chủ.
- Điện thoại thật: xem D147-R05.
