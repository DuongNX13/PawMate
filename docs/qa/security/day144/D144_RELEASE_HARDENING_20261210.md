# D144: gia cố bản release Android/iOS (10/12/2026)

Kết quả: BLOCKED ở lane ký. Phần code và kiểm trên chính file APK release đã đạt. Thiếu keystore release Android và signing Apple cho iOS; cả hai do chủ repo giữ.

## Đã merge
| PR | Nội dung |
|---|---|
| [#34](https://github.com/DuongNX13/PawMate/pull/34) | Release từ chối API rỗng, `http`, localhost/127.0.0.1/10.0.2.2; cờ QA compile-out; Android `allowBackup=false`, `usesCleartextTraffic=false` (debug giữ cleartext); workflow kiểm APK |
| [#35](https://github.com/DuongNX13/PawMate/pull/35) | Gradle ký release bằng keystore từ GitHub secrets; chưa có thì ký debug và báo BLOCKED |

## Lỗi tìm ra (RED trên code cũ)
- T01/T02: build release không truyền `PAWMATE_API_BASE_URL` thì app tự dùng `http://10.0.2.2:3000` hoặc `http://127.0.0.1:3000`. Nay app dừng lúc khởi động với lỗi rõ.
- T02: cờ `PAWMATE_ENABLE_SYSTEM_PROXY`, `PAWMATE_QA_PREFILL_AUTH`, `PAWMATE_QA_AUTORUN_AUTH_SMOKE`, `PAWMATE_INITIAL_ROUTE` có tác dụng cả ở release. Nay là hằng `!kReleaseMode && ...` nên bị loại khỏi binary.
- T03: Android cho phép backup dữ liệu app và không cấm cleartext.
- Lần chạy kiểm đầu: binary release còn chuỗi fallback local vì hàm nhận `isRelease` làm tham số. Đã tách hàm release/debug để compiler bỏ nhánh debug.
- Test `test/core/network/release_guard_test.dart` (8 ca) chạy trong job "Mobile analyze + test" của CI: pass.

## Kiểm trên file APK release (workflow D144 Release Artifact Check)
Build cố tình truyền đủ cờ QA và API `https://pawmate-api-yteu.onrender.com`. SHA-256 APK lần cuối: `5b4e795a61162080ccf2a3ad519665d6cb677d18ab1fe53aa2d19681480664c1`.

| Kiểm | Kết quả |
|---|---|
| `allowBackup` / `usesCleartextTraffic` / debuggable | false / false / không |
| Thành phần exported không cần permission | 1 (launcher). `ProfileInstallReceiver` của androidx cũng exported nhưng cần `android.permission.DUMP` |
| Permission | INTERNET, ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION |
| Binary chứa `http://10.0.2.2`, `http://127.0.0.1:3000`, mật khẩu QA, code proxy | không |
| Binary chứa API HTTPS production | có |
| Chữ ký | **BLOCKED**: debug key |

## Không áp dụng hoặc đã đạt sẵn
- V02 TLS: không có `badCertificateCallback`; `HttpOverrides` chỉ ở proxy QA, nay không có trong release. Dùng kiểm chứng chỉ mặc định của nền tảng; không pinning (không chọn trong threat model).
- V03 deep link: Android chỉ có intent-filter MAIN/LAUNCHER, không có deep link hay custom scheme. `<queries>` cho tel/https/google.navigation/waze chỉ để mở app khác.
- WebView: không dùng.

## Còn thiếu để PASS
1. Keystore release Android và 4 secret GitHub: `PAWMATE_ANDROID_KEYSTORE_BASE64`, `PAWMATE_ANDROID_KEYSTORE_PASSWORD`, `PAWMATE_ANDROID_KEY_ALIAS`, `PAWMATE_ANDROID_KEY_PASSWORD`. Sau đó chạy lại workflow để có APK ký thật.
2. Cài APK ký thật lên thiết bị/emulator, smoke mạng và backup (`adb backup` bị từ chối).
3. iOS: cần tài khoản Apple Developer, chứng chỉ và provisioning để build IPA ký; kiểm ATS và entitlement trên IPA. Chưa có thì iOS BLOCKED riêng.
