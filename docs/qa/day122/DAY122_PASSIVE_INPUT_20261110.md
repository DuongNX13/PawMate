# Day122 — Sửa harness và điều tra native input, 10/11/2026

**Day122 BLOCKED; T003 active; Day123 NOT_STARTED.** Đây là tiến độ đã kiểm chứng, không phải full-Day acceptance.

## Nguyên nhân đã chứng minh và phần chưa chứng minh

| Lượt | Bằng chứng trực tiếp | Kết luận và xử lý |
|---|---|---|
| R22, lịch sử 02/11 | `pm list packages` trả cả TalkBack và `talkbackoverlay`; so sánh nguyên chuỗi thất bại trước thao tác | TEST_DEFECT. Parser yêu cầu đúng một package ID đích trong danh sách, không nhận overlay làm TalkBack. RED exit1 → GREEN 3 tests. |
| R23 | Service bound nhưng `touch_exploration_enabled=0`, dumpsys cũng false | Race lúc khởi động. Chờ đồng thời service/config/touch, hai mẫu liên tiếp, deadline monotonic 10 giây. RED/GREEN 3 tests; R24 trên thiết bị đạt sau khoảng 8 giây. |
| R24 | Root là PermissionController; log `REQUEST_PERMISSIONS` từ UID10166 của TalkBack. Host `grep READY` trả1 khi chỉ có CONNECTING | Thiếu precondition quyền thông báo TalkBack và lỗi polling. Tái sử dụng cách cấp quyền setup đã có trong Day103; snapshot/restore grant và USER_SET/USER_FIXED. Pending không còn bị coi là command failure. |
| R25 | Collector READY, service/touch tồn tại trước/sau, video có frame trước dispatch; gRPC gửi một tap đúng bounds nhưng không có focus Mochi | **Chưa chứng minh nguyên nhân của lỗi accessibility focus.** Không coi driver exit0 là action PASS; không chạy tiếp swipe/double-tap phụ thuộc. |

Sau R25, kiểm tra SDK Flutter đang dùng cho thấy `LiveTestWidgetsFlutterBinding.shouldPropagateDevicePointerEvents` mặc định false. Passive entry chỉ đặt fullyLive, không bật chuyển tiếp. Regression với nguồn `device` tái hiện **counter expected1 / actual0**; sau sửa QA-only, **counter1**. Đây là lỗi nuốt pointer đã chứng minh cục bộ, **không tự chứng minh nó là nguyên nhân duy nhất của lỗi focus Android/TalkBack** (hover/semantics cần proof riêng).

## Thay đổi và kiểm thử

- Package parser: GREEN3; readiness: GREEN3; pending/permission parser: GREEN2. Các controlled mutation RED được giữ, không xóa first-failure.
- R25 Node regression **173 PASS, 0 FAIL, 0 skip**. Coverage các module được instrument: lines92.13%, branches94.59%, functions86.44%; không phải whole-app coverage.
- Thêm `day122_passive_binding.dart`: fullyLive + chuyển tiếp pointer thật, không phát gesture hoặc semantics action. Passive entry gọi helper trước test.
- Regression binding RED1 → GREEN1; sáu suite QA **56 PASS**, coverage command exit0. Analyze đầu tiên exit1 do import dư được giữ; bỏ import và analyze-final exit0, green-final exit0.
- LCOV mặc định không bao gồm integration helper: coverage >=80% của helper **NOT_MEASURED**, không lấy coverage app làm thay thế.
- Không sửa production852, API/backend/router/flags/lockfile/SRS/cloud/toolchain/driver/collector hoặc gate Day122 gốc. Không cài dependency. Full-app test/build/dependency audit không chạy lại trong lượt QA hẹp này.

## Kết quả native R25 và giới hạn

- Cùng QA APK `fe327425ce9704cff3c00587b0ca96fc54022c525a53809f4f01419d82e73cb2`, 173793177 byte; installed hash đúng. Các input pin được xác minh trước dispatch. Không build trong R23–R25.
- Ba lượt dùng chung deadline **06:27:29.388Z**, cleanup reserve06:17:29Z, không gia hạn. R25 runtime06:12:47–06:15:01Z; coordinator terminal exit1 và cleanup06:16:53Z.
- **1 gesture attempted, 0 verified actions**, 1/3 read-only state observations. Không cộng checkpoint thành TalkBack journey.
- Collector FINISHED **exit0, cleanup_complete=true**. Field `collector_finished=false` trong runtime-result nghĩa là đường nghiệm thu bình thường chưa tới; terminal collector trong failure-finally vẫn được giữ và xác minh riêng.
- Recorder có839 decoded frames,1080×2400, exit0 nhưng stderr158 byte cảnh báo DTS không tăng. Không coi remux duration là thời gian thật, không claim video acceptance hoàn chỉnh. Không upload raw evidence.
- Permission thông báo TalkBack trước/sau đều denied, USER_SET/USER_FIXED false, restore/readback PASS. Settings/font/display restore/readback, AVD config, serial/PID/ports cleanup PASS; shared ADB được giữ.
- Publication raw artifacts: R22=45, R23=44, R24=51, R25=80. Manifest và cleanup/provenance tách khỏi acceptance; tất cả native attempt còn FAILED, delta TalkBack0.

## Còn thiếu để Day122 PASS

1. **APK cũ đã stale** sau thay đổi QA binding. Cần build QA mới, pin toàn bộ build inputs, rồi kiểm tra đúng Home/Pet passive với focus/action/outcome; không rerun run đã seal, không đổi driver để né lỗi.
2. Bảy genuine TalkBack journeys chưa được nghiệm thu; năm system cases còn mở.
3. Reconciliation125 ID giữ nguyên: static113 gồm71PASS/23CAPTURE_REQUIRED/11FAIL/8REVIEW_REQUIRED. Runtime113 kế thừa không phải visual/action PASS. Bảy lỗi fixture và bốn finding Back/safe-area vẫn cần proof tương ứng.
4. Diagnostics112 intervals đã liên kết:104 không match bộ scan,8 cần triage; Onboarding stress boot riêng còn thiếu clock proof. Không hạ các lỗi này chỉ vì test exit0.

**Không bắt đầu Day123.** Bước kế tiếp là kiểm chứng bản sửa binding trên APK QA mới trong một envelope hợp lệ, không chạy lại package/readiness experiments đã đóng. Nếu focus vẫn không chuyển sau correction, giữ failure và dừng nhánh theo contract.

## Nguồn kiểm tra

### Follow-up R26 — đã kết thúc, không thử input thêm

- APK QA mới `aee116d807280e3389a82c0acdcb880dcb1a73df8288f84bb5d873110b73563e`, 173803121 byte, chứa helper chuyển tiếp pointer. Build exit0; stderr Kotlin daemon/cache fallback được giữ, không suy luận fail chỉ từ stderr.
- Native 06:27:25–06:29:41Z vẫn thất bại tại focus chính xác “Mochi, tình trạng KHỎE”: một tap attempted, **0 verified actions**. Bản sửa binding cục bộ **không đủ giải thích/giải quyết lỗi TalkBack focus**. Không đổi driver, gesture recipe hoặc chạy thêm matrix trên nhánh input này.
- Restore/readback settings/display/notification grant và flags; owned PID/serial/ports; AVD config: PASS, cleanup kết thúc 06:31:34Z. Native failure giữ nguyên; không biến cleanup PASS thành acceptance PASS.
- Publication `publication-20261110-r26-terminal`: 91 raw artifact, manifest SHA `fd0380d967d8051d1ec8a212c85bfe31421d84b317e5e1d80f255be3121978ac`. Deadline R26 07:04:15Z không thay đổi.
- Bước tiếp theo đã tách sang R27: bảy corrected-fixture **native-render** captures (DT01×3, DT02×2, DT08×2), không phải retry TalkBack hoặc thay thế proof focus/action. R27 06:35:36–07:20:36Z gồm toàn bộ chuẩn bị/build/capture/cleanup, một build/một boot, không native correction, chừa 10 phút cleanup.
- Các mục “APK mới chưa build” ở phần trước là lịch sử tại R25, đã được R26 giải quyết; lỗi focus và toàn bộ genuine TalkBack acceptance vẫn mở. Full Day122 BLOCKED, Day123 NOT_STARTED.

- Local binding: `output-evidence/ui-v033-v034-runtime/day-122/passive-binding-local-20261110/{validation,manifest}.json`.
- Raw R25: `closure-20261110-r25/native/{runtime-result,service-before,service-finally,talkback-permission-restore}` và `collector-failure/screen.xml.events.jsonl`.
- Publications: `publication-20261110-r24-terminal` và `publication-20261110-r25-terminal`, mỗi nơi có manifest, acceptance và cleanup/provenance validation riêng.
- Báo cáo trước và denominator: `DAY122_R21_DIAGNOSTICS_AND_CHAT_20261102.md`, `DAY122_ENTRY_CONTRACT.md`, reconciliation-20261102.

Tự kiểm tra scoped implementation; không claim independent review. Nguyên tắc readiness/source-of-truth đã có, vấn đề là chưa được áp dụng đầy đủ trong successor harness; không bổ sung global rule trùng lặp.
