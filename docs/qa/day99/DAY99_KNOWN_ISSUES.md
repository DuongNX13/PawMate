# Day 99 — Known issues register

## Product defects

- P0 mở: `0`.
- P1 mở: `0`.
- Không phát hiện regression nghiệp vụ/UI mới trong full suite hoặc tám Android journey.

## Harness findings đã đóng

| ID | Hiện tượng | Phân loại | Xử lý | Trạng thái |
|---|---|---|---|---|
| D99-HARNESS-001 | Emulator chưa online ở lần chạy đầu | Environment | Boot và xác minh API 35 trước test | CLOSED |
| D99-HARNESS-002 | Gradle daemon treo khi chuyển journey | Harness | Cô lập journey, timeout 240 giây, `gradlew --stop` sau từng journey | CLOSED |
| D99-HARNESS-003 | `compressDebugAssets` trùng `kernel_blob.bin` sau run dở | Generated build output | Dừng daemon, `flutter clean`, tạo lại dependency rồi chạy green | CLOSED |
| D99-HARNESS-004 | `pub get` không tạo symlink desktop khi Developer Mode tắt | Environment | Tạm tắt Windows target chỉ trong dependency refresh, khôi phục `.flutter_settings` exact hash | CLOSED |

Hai file iOS Flutter environment và `mobile/android/local.properties` do tool sinh lại trong recovery không phải product source; chúng được liệt kê riêng trong validation và không tính là source drift. A0 source/navigation giữ exact hash.
