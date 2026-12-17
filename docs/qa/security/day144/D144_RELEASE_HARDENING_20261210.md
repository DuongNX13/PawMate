# D144: gia cố bản release Android/iOS (10/12/2026)

Kết quả: Android PASS; iOS BLOCKED (chưa có signing Apple). D144 chưa PASS toàn bộ vì roadmap yêu cầu iOS có artifact và thiết bị riêng.

## Đã merge
| PR | Nội dung |
|---|---|
| [#34](https://github.com/DuongNX13/PawMate/pull/34) | Release từ chối API rỗng, `http`, localhost/127.0.0.1/10.0.2.2; cờ QA compile-out; Android `allowBackup=false`, `usesCleartextTraffic=false` (debug giữ cleartext); workflow kiểm APK |
| [#35](https://github.com/DuongNX13/PawMate/pull/35) | Gradle ký release bằng keystore từ GitHub secrets; chưa có thì ký debug và báo BLOCKED |
| [#36](https://github.com/DuongNX13/PawMate/pull/36) | Lưu APK đã ký làm artifact 14 ngày để smoke |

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

## Android: APK ký thật
- Chủ repo tạo keystore (RSA 4096, PKCS12) và nạp 4 secret bằng script `D:/Claude Code/Documents/pawmate-android-keystore.ps1`; Claude chỉ nạp alias, không thấy mật khẩu.
- Workflow chạy trên `main` (run 48524913596): 10/10 PASS, gồm `signed with a non-debug certificate`. Chứng chỉ `CN=PawMate, O=PawMate, C=VN`, SHA-256 `c9d17595db51136a75fe3f148053b93a2413e14c1b5e0daaf41b50dd523adb3e`.
- APK dùng để smoke (run của PR #36) SHA-256 `e5a09af254920876c5b68d5c85e3d849aba652df4121ef2a437e5b946c2b3866`, khớp hash trong log kiểm của cùng run.

## Smoke trên emulator (AVD PawMate_API_35, Android 15)
- Cài và mở: không crash. `dumpsys package` cờ `[ HAS_CODE ALLOW_CLEAR_USER_DATA ]`: không ALLOW_BACKUP, không DEBUGGABLE.
- Build truyền `PAWMATE_INITIAL_ROUTE=/home` nhưng app mở màn giới thiệu; truyền `PAWMATE_QA_PREFILL_AUTH=true` nhưng ô đăng nhập trống.
- Đăng nhập email giả: lần đầu app báo "Không thể kết nối tới máy chủ PawMate." vì Render gói free vừa khởi động lại instance (timeout app 10 giây). Lần hai server ghi `POST /auth/login` lúc 17:43:17 và trả 401 sau 2,3 giây. App gọi production qua HTTPS được; log không có email hay mật khẩu.

## Phát hiện mới, ngoài phạm vi D144
- Log production ghi `remoteAddress":"127.0.0.1"` cho mọi request: Render chuyển tiếp qua proxy cục bộ và backend chưa đặt `TRUSTED_PROXY_CIDRS`. Hệ quả: quota theo IP (ví dụ login 30 lần/15 phút) dùng chung một bộ đếm cho mọi người dùng; 30 lần sai từ bất kỳ ai làm mọi người bị 429 trong 15 phút. Quota theo tài khoản vẫn đúng. Sửa cần đổi biến môi trường production sau khi đo cách proxy của Render ghi `X-Forwarded-For`.
- App chờ 10 giây, ngắn hơn thời gian Render free khởi động lại (khoảng 50 giây), nên lần đầu sau khi server ngủ luôn báo lỗi kết nối.

## Còn thiếu để PASS
1. iOS: cần tài khoản Apple Developer, chứng chỉ và provisioning để build IPA ký; kiểm ATS và entitlement trên IPA, chạy trên thiết bị hoặc simulator. Chưa có thì iOS BLOCKED.
