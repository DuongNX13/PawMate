# Day103-deviation — Android GPS cold-start

## Kết quả: GPS fix VERIFIED; toàn bộ lane BLOCKED

User đã duyệt sửa production accuracy và chạy lại kiểm thử. Đã sửa đúng một file production: `mobile/lib/features/rescue/data/rescue_location_service.dart`. Android dùng high accuracy cho one-shot, nền tảng khác giữ medium; timeout 8s, permission/service handling và fallback không đổi. Không warming call, không đổi flags/router/API.

Hai callers production: picker và rescue_map_provider. Vet/Adoption có service riêng, không bị sửa. Gate Day103 gốc không được thay thế.

## Red/green và regression

| Proof | Thực tế |
| --- | --- |
| Test mới chạy trước sửa | RED exit 1: expected high, actual medium; 10 case khác qua |
| Service + picker sau sửa | GREEN exit 0, 19/19 |
| Flutter analyze toàn mobile | exit 0, không issue |
| Full mobile với coverage | exit 0, 829 PASS + 1 conditional skip; line coverage 86.10% |
| QA APK sau sửa | build exit 0, Gradle 19.2s |
| Cold GPS actual picker | 4.218s, 10.7768983 / 106.7009, chưa Confirm trước khi người dùng bấm |
| GPS phục hồi sau bật location/relaunch | 4.532s; không clear app data hoặc reinstall giữa service-on và recovery |

QA APK SHA256 `a0a8132c0b978b4f86c0a389ad825a69509c558188dde988b1e9cf609ca1ac82`.
Launcher QA chỉ bổ sung decorator ghi thời gian và kết quả, gọi thẳng production service; không dùng fake GPS. Build không bật D103_GPS_DIAGNOSTIC. Các phép đo warm-up độc lập của lượt trước không nằm trong proof post-change.

## Matrix thực thi và giới hạn

| Case | Verdict | Evidence/giới hạn |
| --- | --- | --- |
| AER-01 | PASS trong smoke scope | Immutable APK installed hash đúng e69c…; stable onboarding screenshot/XML. Capture đầu quá sớm ở launcher hệ thống; capture stable sau đó mới có app. Không sửa APK gốc |
| AER-02 | PASS | aer02-gps-cold, aer02-scroll-confirm, aer02-confirm: fixture trong tolerance, 4218ms, preview trước Confirm, RESULT CONFIRMED sau tap |
| AER-03 | PARTIAL | Real PermissionController precise/while-in-use được cấp; GPS retry + Confirm qua. User/capture delay vượt outer10s làm attempt đầu stale; chưa chứng minh grant tức thời không cần retry |
| AER-04 | PASS fallback flow; live-region device proof còn thiếu | Deny thật → permission error → nhập latitude/longitude → Apply/Confirm trả đúng tọa độ. Source có liveRegion, chưa lấy đủ device accessibility property lúc error |
| AER-05 | PARTIAL | Real deny-and-dont-ask-again, USER_FIXED; request tiếp không lặp dialog, error514ms. Confirm vị trí manual đã chọn trước đó qua; chưa nhập tọa độ mới từ blank state ở denied-forever |
| AER-06 | PARTIAL | Service off error18ms, manual position trước đó vẫn Confirm được. Chưa nhập lại blank manual trong chính case này |
| AER-07 | PASS recovery scope | Service on + grant restored + force-stop/relaunch không clear/reinstall; GPS4532ms đúng fixture |
| AER-08 | NOT_RUN | Chưa fault network thật; synthetic map button không được dùng để thay proof |
| AER-TB-01…06 | BLOCKED/NOT_PROVEN | TalkBack15.0 bound + touch exploration1 + font2 có proof; chưa chứng minh đầy đủ picker journeys, focus/actions |

Không suy diễn số lượng capture thành số testcase PASS. 8s đo acquisition không bao gồm thời gian người dùng suy nghĩ trong permission dialog; production picker còn outer10s nên AER-03 slow-user path phải review riêng, không claim được fix bởi accuracy change.

## Harness failures đã giữ lại

1. AER04 Back để đóng IME đã đóng sheet vì IME không mở đầy đủ; preserve `aer04-lat-ime-close`. Correction bỏ Back, nhập hai field và Confirm thành công.
2. AER05 lần deny thứ hai Android đổi resource-id thành `permission_deny_and_dont_ask_again_button`. Giữ locator-failure và chọn đúng control quan sát được; đây là state-specific locator, không che product failure.
3. AER06 xuất hiện GMS warning “No location access”; dismiss Close rồi kiểm tra service vẫn OFF.
4. `uiautomator dump` suppress accessibility service mặc định; TalkBack khởi tạo/notification dialog lặp. Android [UiAutomation docs](https://developer.android.com/reference/android/app/UiAutomation) có cờ `FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES`.
5. Thêm shell-only `Day103AccessibilityDump.java`, flag1. Lần đầu collector thiếu main Looper, FATAL thuộc PID11373 của collector (không phải PawMate); lưu `collector-first-failure.log`. Một correction thêm prepareMainLooper; capture mới exit0. Không claim zero-fatal cho toàn bộ raw log.
6. Collector mới không suppress service nhưng ADB gesture/key injection chưa thay đổi accessibility focus có oracle rõ ràng (focus giữ ở launcher heading). Dừng lặp, không claim TalkBack actions PASS. Cần input bridge/harness proof riêng trước khi tiếp tục journeys; không chữa product UI khi chưa xác định root cause.

## Rollback / provenance

AVD chạy từ bản sao offline dưới `deviation-20260907/avd-working`, ANDROID_AVD_HOME chỉ đặt trong process launch và phục hồi ngay. hardware-qemu.ini trỏ data partition vào clone; không dùng read-only flag làm chứng minh rollback. Original AVD hashes before/after được finalizer so sánh. Bản clone chứa dữ liệu test, giữ local để tái hiện, không bundle production.

Cleanup: tắt TalkBack/touch exploration, font1, locationON, force-stop QA rồi dừng đúng serial5556/PID41208; bỏ P alias, local.properties D path. Chi tiết xác minh trong `deviation-validation.json`.

Finalizer đã chạy exit0: AVD gốc không đổi, 7 protected paths không đổi, original gate không đổi; local.properties khớp backup, emulator đã dừng, P mapping không còn. Manifest 2807 tệp, kiểm tra lại zero hash/byte mismatch. Lượt finalizer đầu đọc JSON array thành một phần tử trên Windows PowerShell5 gây false-negative; giữ `deviation-validation-first-failure.json`, sửa cách enumerate một lần rồi xác minh lại. Không coi lỗi harness này là product/AVD mutation.

Nguồn `rescue_location_service.before.dart` giữ rollback trước fix. Source delta này được user duyệt; không rebaseline các protected paths khác. Bằng chứng local chưa chứng nhận PII/secret scan cho upload. Backend/iOS/dependency audit không chạy lại trong deviation accuracy này; không claim PASS mới cho các lane đó.

## Bước còn lại trước Day104/105

- Chứng minh cơ chế input với TalkBack không bị collector can thiệp (ưu tiên native input bridge hoặc instrumentation không suppress); hoàn tất sáu journeys.
- Hoàn tất AER03 grant nhanh/slow-user behavior, AER04 live-region tree, blank manual AER05/06 và actual network unavailable AER08.
- Chạy lại các case bị ảnh hưởng nếu cần product delta mới; phải ghi deviation cụ thể trước sửa ngoài accuracy.
- Chỉ đóng addendum khi đầy đủ điều kiện; Day104/105 hiện NOT_STARTED.
