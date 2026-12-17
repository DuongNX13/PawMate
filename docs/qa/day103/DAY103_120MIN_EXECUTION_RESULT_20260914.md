# Day 103 — Kết quả lượt 120 phút Android revalidation

## Cập nhật run `closure-20260914-1010-r3`

**BLOCKED; Day 104 vẫn `NOT_STARTED`.** Lượt mới đã đóng sớm sau khi failure class GPS lặp lại qua một correction có bằng chứng, nhằm giữ đủ thời gian rollback thay vì tiếp tục retry để lấy kết quả xanh.

- Local harness gate: PASS. Canary IME cuối `ime-one-touch-canary-c6` đạt 12/12 machine oracle: TalkBack mở picker, focus đúng, Gboard nhập `1`, rồi Delete trả field về rỗng; collector và video recorder đều hoàn tất.
- Ba journey độc lập đạt machine oracle nhưng chưa đủ acceptance review: TB-02 focus order 16/16, TB-03 Confirm disabled 16/16, TB-06 Hủy 17/17 và focus quay lại launcher. Chúng được ghi `REVIEW_REQUIRED`, không nâng thành PASS từ một boolean/exit code.
- AER-01 PASS: APK bất biến có source/installed SHA-256 `e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad`, cold-launch tới UI ổn định; log capture không có `FATAL EXCEPTION`, `ANR in`, `E/flutter` hoặc `PlatformException`.
- AER-02 BLOCKED: app đi tới `acquiringPosition`; `adb emu geo fix 106.7009 10.7769` trả `OK` và `dumpsys location` ghi đúng fixture, nhưng picker không có `D103_PICKER_GPS_RESULT` trong cửa quan sát. Sau đó `uiautomator` báo null root, screencap kéo dài khoảng 56 giây và `adb pull` thất bại `Input/output error`. Điều này chưa đủ phân biệt product defect với emulator/system instability, nên không gắn nhãn bug production.
- Matrix được đóng với đúng 15 ID: **1 PASS, 1 BLOCKED, 3 REVIEW_REQUIRED, 10 NOT_RUN**. Acceptance validator FAIL đúng contract; cleanup validator PASS.
- Cleanup online/readback PASS: settings, location, network, permissions và flags được restore theo snapshot; collector được xóa; serial/PID owned được dừng; AVD gốc, protected paths và gate gốc không đổi.

Artifacts chính của run mới: `partial-manifest.json`, `validation.json`, `final-device-cleanup.json`, `AER-02-c4/*`, `tb02-focus-order/*`, `tb03-confirm-disabled/*` và `tb06-cancel/*` dưới evidence root `closure-20260914-1010-r3`.

### Kết luận kỹ thuật

Blocker còn lại không phải recipe focus/IME. Đối chiếu offline xác nhận Android `system_server` đi vào pre-watchdog và dump ANR ngay trong AER-02; không có provider delivery event mới sau geo injection. Ca được phân loại `DATA_OR_ENV_FAILURE`, không phải product defect. Harness đã đủ để chạy gesture và thu evidence, nhưng 10 case còn lại chưa được chạy. Vì gate yêu cầu 15/15 PASS, không có cơ sở hợp lệ để mở Day 104. Chi tiết: `docs/qa/day103/DAY103_AER02_ROOT_CAUSE_20260914.md`.

## Kết luận

**PARTIAL / BLOCKED. Day 104 chưa được mở.** Lượt `closure-20260911-1723-r3` bắt đầu lúc 17:23:15 và hết hạn 19:23:15 ngày 11/09/2026 (+07). Cửa phút 30 đạt, nhưng cửa phút 50 không đạt vì IME canary chưa hoàn tất. Theo contract, không chạy chín Android case và sáu TalkBack journeys còn lại.

## Đã thực hiện và quan sát trực tiếp

- Local gate: 25/25 Node harness tests PASS, checkpoint tests PASS, replay counterfactual PASS; PowerShell parser không báo lỗi tại thời điểm local gate. Kiểm chứng offline cuối ngày 14/09 chạy lại trên PowerShell 7.6.4 cũng PASS; here-string terminator của test checkpoint được đặt đúng cột 1 để script parse ổn định trên runtime này.
- Clone API 35 được boot bằng software renderer sau khi restore snapshot lượt cũ. Settings từng key, network và APK QA installed hash được đối chiếu; SHA-256 APK QA là `37914FEACD0A5EDF7B705A04D2656849D65BD056A2F228E7A2FC73C3C72D2AB7`.
- Focus-order canary first failure: swipe từ Confirm ở sát đáy dùng Y nằm trong vùng gesture hệ thống nên focus không rời Confirm. Sau một correction giữ swipe TalkBack ở giữa màn hình, 14/14 stop đạt machine oracle, gồm counter, Confirm disabled và Hủy.
- IME first failure: collector không chấp nhận window Gboard vì Android 15 báo IME `type=2`, visible nhưng `focused=false`; selector được siết theo package + type + uniqueness và local checkpoint test PASS.
- IME blocker cuối: Gboard TalkBack direct-touch nhập `1` ngay ở lần chạm key đầu. Recipe cũ tiếp tục double-tap nên giá trị thực là `11`, khác expected `1`. First failure được giữ tại `picker-ime-one-char-canary-c4/result.json`. Recipe được sửa offline thành một tap có outcome value, nhưng không chạy lại vì đã qua cửa phút 50.
- Crash scan trên logcat cuối: 0 match cho FATAL EXCEPTION, ANR, DartVM, Unhandled Exception, PlatformException và MissingPluginException. Đây không phải crash proof cho 15 case chưa chạy.
- Runtime harness được khóa và kiểm chứng bằng PowerShell 7.6.4. `powershell.exe` 5.1 vẫn không phải runtime được chứng nhận cho test UTF-8 tiếng Việt này; không dùng kết quả parser 5.1 thay oracle của lane.

## Acceptance và cleanup

- Manifest có đúng 15 ID duy nhất: 3 `BLOCKED`, 12 `NOT_RUN`, 0 `PASS`.
- Acceptance validator: **FAIL** như mong đợi; không biến provenance/canary thành acceptance.
- Cleanup ban đầu đã restore/readback settings, network, permissions, xóa collector và giữ nguyên protected files/AVD gốc, nhưng serial chưa biến mất trong cửa chờ 15 giây nên file gốc vẫn `FAIL`.
- Reconciliation ngày 14/09 xác nhận ADB không còn serial 5556 và PID owner không tồn tại; kết hợp với readback online trước khi kill, cleanup validator đạt **PASS**. File FAIL lịch sử không bị ghi đè.
- PII/secret scan không thấy secret pattern, nhưng có email/phone-like patterns trong raw logcat; raw evidence giữ local và phải redact trước khi chia sẻ.

## Matrix cuối

| Nhóm | PASS | BLOCKED | NOT_RUN |
| --- | ---: | ---: | ---: |
| AER-01…AER-08, gồm 03a/03b | 0 | 0 | 9 |
| AER-TB-01…06 | 0 | 3 | 3 |
| Tổng | 0 | 3 | 12 |

Các row TB bị BLOCKED là TB-02 (canary chung, chưa review/independent acceptance), TB-03 (Confirm disabled chỉ nằm trong canary chung) và TB-05 (IME actual `11`). Không gộp một canary thành nhiều PASS.

## Thay đổi harness

- `Invoke-Day103GestureCanary.ps1`: action trace chứa target/window/role/bounds, Android uptime, raw driver evidence, before/after tree và outcome `value/enabled/selected`.
- `acceptance.mjs`: khóa driver hash, kiểm tra raw driver evidence, liên kết swipe với accessibility-focus event và yêu cầu action trace.
- `Day103Checkpoint.ps1`: nhận diện duy nhất current IME window trên Android 15 mà không dựa sai vào `focused=true`.
- Cleanup validator kiểm tra settings, network, permission flags, collector, process identity/start time/command line/clone path và null-setting delete policy.

## Việc còn lại chính xác

Không tiếp tục run đã hết hạn. Lượt thiết bị kế tiếp, nếu được duyệt riêng, bắt đầu từ recipe direct-touch đã sửa và chỉ chạy canary IME một lần. Chỉ khi canary đó PASS mới chạy 15 case độc lập. Không sửa production để giải quyết blocker harness này. Day 104 chỉ mở sau khi Android addendum có đủ 15/15 PASS và cả acceptance/cleanup validators PASS.

## Evidence chính

- Run: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260911-1723-r3/`
- `partial-manifest.json`: denominator 15 và verdict từng case.
- `validation-final.json`: lần validate cuối, acceptance FAIL với 51 lỗi thiếu/không đạt evidence; cleanup PASS.
- `cleanup-reconciliation.json`: readback + final process/serial reconciliation.
- `protected-final-check.json`: năm build inputs và gate gốc giữ nguyên hash.
- `pii-secret-scan.json`: raw evidence chưa được chứng nhận để upload.
