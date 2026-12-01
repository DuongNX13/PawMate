# Day103 — GPS provider diagnostic (2026-09-07)

## Kết luận

Đã tái hiện lỗi cold-start của cấu hình production trên API35. Không phải đường truyền `emu geo fix` hoàn toàn hỏng: cùng fixture qua Android location service được hai chế độ high-accuracy trả về đúng. Lane revalidation chưa PASS; Day104/105 chưa bắt đầu. Chưa sửa production.

| Phép đo thật | Kết quả | Thời gian |
| --- | --- | --- |
| Production cold — medium accuracy | Timeout | 8405 ms (gồm kiểm tra service/permission) |
| Geolocator fused high | 10.7768983, 106.7009; accuracy 5 m; isMocked=false | 3658 ms |
| Android LocationManager high | 10.7768983, 106.7009; accuracy 5 m; isMocked=false | 4051 ms |
| Production warm — medium accuracy | 10.7768983, 106.7009 | 13 ms |

Fixture công khai: latitude 10.7769, longitude 106.7009. Sai số latitude 0.0000017 độ, longitude 0, trong tolerance 0.001. Đây là emulator injection, không phải phần cứng GPS thật dù platform trả `isMocked=false`.

## Nguyên nhân và giới hạn kết luận

- Source local Geolocator Android 5.0.2: `FusedLocationClient.toPriority` ánh xạ medium sang `PRIORITY_BALANCED_POWER_ACCURACY`; high sang `PRIORITY_HIGH_ACCURACY`.
- `dumpsys location` ghi GPS HIGH_ACCURACY lúc 09:20:03.258, đúng thời điểm fused-high bắt đầu; không có GPS request production-cold tương ứng. Vị trí GPS/fused chuyển sang fixture sau high request.
- Production nhận vị trí rất nhanh ở lượt warm: không được lấy warm-cache result làm bằng chứng cold-start PASS.
- Xác nhận lỗi AER-02 ở cấu hình production/environment này. Không suy rộng thành mọi thiết bị Android đều lỗi; chưa chứng minh hardware GPS hoặc chất lượng phát âm TalkBack.
- Android LocationManager API35 chọn system fused provider khi có; không mô tả phép đo thứ ba là bypass fused hoàn toàn.

## Thực thi và bằng chứng

- Test-only launcher: `mobile/integration_test/day103_android_emulator_revalidation_app.dart`, bật riêng `--dart-define=D103_GPS_DIAGNOSTIC=true`. Bốn phép đo, không retry, không override service của picker.
- Runner: `scripts/qa/day103/Invoke-Day103GpsDiagnostic.ps1 -Action Probe`; command journal lưu từng command, serial, timestamp, stdout/stderr và exit code.
- Analyze exit 0; focused picker tests 8/8 PASS; APK build exit 0 (Gradle 61 s); runner exit 0 chỉ có nghĩa thu thập đủ diagnostic, không phải gate PASS.
- APK diagnostic SHA256: `6050c914295d99c75ff2f1e0dd02ff65b9c32f467f241c4d62200ffe33850997`; installed base.apk cùng hash.
- Evidence root: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/gps-diagnostic-20260907`.
- `Probe-logcat.txt`, `Probe-location.txt`, `Probe-screen.xml`, `Probe-screen.png`; ảnh kết quả đã xem trực tiếp. Không có match `FATAL EXCEPTION`, `ANR in`, `E/flutter`, `PlatformException` trong logcat của lượt đo này.
- Không chạy lại full mobile/backend regression, coverage, dependency audit vì chỉ bổ sung diagnostic test-only, không nâng dependency hay thay production. Không claim các gate đó mới PASS.

## Day103-deviation đề xuất — chưa được phép sửa production

1. Planned scope: chỉ Android revalidation, cấm production writes.
2. Proposed actual scope: sửa lựa chọn accuracy cho thao tác người dùng yêu cầu vị trí hiện tại trên Android, vẫn giữ deadline, permission/service handling, manual fallback và confirm-only persistence.
3. Phương án ưu tiên: Android high accuracy cho one-shot request; không dùng warming request ngầm, không sửa feature flag/router/API, không đổi iOS behavior ngoài phạm vi.
4. Bổ sung red/green regression về location settings và cold-start device proof; không dùng kết quả diagnostic thay cho proof của bản production đã sửa.
5. Rà soát callers của shared service trước khi sửa (Home/Vet/Rescue có thể cùng dùng), giới hạn delta và test caller compatibility.
6. Sau fix: chạy đầy đủ AER-01…08 và sáu TalkBack journeys. Chỉ chuyển Day104/105 khi gate đủ bằng chứng PASS.
7. Blocker hiện tại: cần approval cho deviation production; không đánh dấu proposal này đã triển khai.

## Cleanup

Production service, pubspec.lock, local.properties và gate Day103 gốc khớp hash trước diagnostic. Emulator được khởi động với read-only/no-snapshot flags nhưng raw userdata qcow2 hash thay đổi; không claim byte-identical AVD rollback. Kiểm tra boot lại để phân biệt thay metadata image với thay dữ liệu app; kết quả cuối lưu trong validation của diagnostic. Bằng chứng raw chỉ lưu local, chưa chứng nhận redaction/upload.

Boot kiểm tra: package codePath/version/install timestamps trùng capture trước cài diagnostic; installed APK không phải diagnostic APK. Không có hash installed APK trước lượt đo nên không khẳng định toàn bộ app-data giống hệt. Settings kiểm tra lại: accessibility=0, font scale=1.0, location=true. Cả hai emulator launcher PID 46548/43652 đã dừng; adb không còn emulator-5556, P: absent. Không ép restore bằng APK cũ vì baseline AVD live khác ghi chú lịch sử.
