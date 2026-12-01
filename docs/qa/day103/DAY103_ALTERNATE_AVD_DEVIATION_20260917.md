# Day 103 Android — alternate AVD deviation — 2026-09-17

## Mục tiêu

Đóng blocker môi trường của `closure-20260916-1245-r3` bằng một system image
Android khác, trong khi giữ nguyên APK QA, APK bất biến, source fingerprint,
driver, collector và toàn bộ oracle của matrix 15 case.

## Planned scope và actual scope

- Planned scope gốc: Android API 35 là primary; API 36 chỉ là contingency cho
  TalkBack.
- Actual deviation: lượt đầu dùng clone dùng-một-lần từ
  `Pixel_7_Pro_API_36`, Android 36, Google APIs x86_64, GPS enabled, RAM
  4096 MB. Lượt này không xuất hiện trên ADB và host log đi vào crash-consent
  path với `bad color buffer handle`; first-failure được giữ trong run
  `closure-20260917-0915-r4`.
- Correction duy nhất cho failure class boot/graphics dùng `PawMate_AVD`, vẫn
  Android 36 Google APIs x86_64 nhưng giữ geometry Pixel 7 giống primary API 35
  đã boot ổn định. Correction không đổi APK, driver, collector hoặc oracle.
- Lượt geometry correction lặp lại đúng crash-consent trước ADB. Root cause
  được thu hẹp sang host Qt/crash-report path, nên canary kế tiếp dùng các flag
  emulator chính thức `-no-window -crash-report-mode never -no-metrics`; đây là
  tách UI host khỏi guest, không đổi system image, artifact hoặc oracle.
- Lý do: trên clone API 35, emulator controller nhận fixture
  `10.7769,106.7009` nhưng Android LocationManager giữ tọa độ mặc định. Cùng một
  clone/driver không được retry tiếp.
- Dependency: serial `emulator-5556` phải trống; source AVD chỉ được đọc; clone
  phải nằm trong evidence root của run và bị xóa/dừng có kiểm chứng khi đóng.

## Allowlist

- `scripts/qa/day103/**`
- `docs/qa/day103/**`
- `docs/management/gates/D103-ANDROID-REVALIDATION-20260917.json`
- `docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/**`
- `Knowledge log/**`

## Denylist

- Production Flutter UI, service, business logic, backend, router và feature
  flags.
- `mobile/pubspec.lock` và gate gốc `D103-EXIT-20260904.json`.
- AVD nguồn trong `C:/Users/duongnx/.android/avd`.
- Day 104/105 trước khi Day 103 acceptance và cleanup cùng PASS.

## Canary và stop condition

1. Controller `setGps/getGps` phải trả fixture.
2. Android LocationManager phải ghi nhận fixture trong sai lệch `0.001°`.
3. Picker thật phải phát kết quả GPS trong 8 giây acquisition, không tính thời
   gian permission dialog.
4. TalkBack package/service phải có trên image trước khi chạy journey.
5. Chỉ một correction dựa trên evidence cho mỗi failure class. Không đổi
   driver/framework và không sửa production để lấy kết quả xanh.

Nếu canary đạt, chạy tiếp 15 case/subcase với cùng artifact cuối. Nếu canary
không đạt sau correction, giữ first-failure và chuyển sang chẩn đoán chính xác
tầng system-image; không relabel thành PASS.

## Rollback và evidence

- Lưu hash/byte count của AVD source metadata, APK, source, driver và collector.
- Lưu PID, start time, command line, serial và clone path.
- Khôi phục settings/network/permissions, xóa collector, dừng đúng process và
  xác minh serial biến mất.
- Gate Day 103 chỉ PASS khi đủ 15 case PASS và hai validator PASS.
