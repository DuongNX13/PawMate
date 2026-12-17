# Day122 — R5 isolated-build và DT08 native checkpoint

Ngày: 21/10/2026. **Day122 BLOCKED; Day123 NOT_STARTED.** T003/W2 vẫn active.
Đây là tiến độ một nhánh QA, không phải full Android acceptance hoặc independent review.

## Kết quả đã xác minh

- Build trong bản sao nguồn riêng `_scratch/d122-r5/mobile`, không xóa hoặc sửa cache build gốc.
  1.329 file nguồn/cấu hình được đối chiếu hash; fingerprint 852 protected files giữ nguyên
  `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.
- `flutter pub get --offline --enforce-lockfile` exit0; lockfile không đổi.
  Một build QA exit0; ZIP preflight đủ45 required assets, gồm AssetManifest/FontManifest.
  Không nâng SDK/dependency, không sửa production hoặc Supabase.
- APK QA:174244261 bytes, SHA256
  `ff0d1f21dd2a5603dfaa6836c6ef686e5eb5d0caea72ba7d2b410d4b1a001065`.
  Installed APK hash khớp. Không dùng APK này thay production APK bất biến.
- API35/serial5556, logical360×800, physical1080×2400, font1.0: mở đúng
  `RescueReportReviewSheet`, foreground key và title đúng; ba checkpoint được ACK.
  Flutter test driver exit0, assertion publish-count0 nằm trong recipe. Không publish backend.
- Đã xem trực tiếp cả ba PNG gốc1080×2400 và đối chiếu source sheet. Nội dung pet,
  privacy switches, media confirmation và hai CTA hiển thị, không thấy chữ tràn ở vùng đã thu.
  Middle đã tới cuối nên ảnh middle/end trùng; không tính thành hai bằng chứng độc lập.
  Kết quả này chỉ hỗ trợ static visual của DT08/360, không chứng minh action/TalkBack.

## First failure được giữ nguyên, không đổi FAIL thành PASS

Native runner exit1 sau ba checkpoint. `runtime-result.json` ghi:

1. Sau final ACK, runner tiếp tục poll `run-as`; Flutter drive đang stop/uninstall app,
   nên package data đã biến mất trước event driver-close của Node.
2. Cleanup kiểm tra PID10580 còn sống rồi gọi taskkill, nhưng process tự thoát giữa hai bước.
   Taskkill báo process-not-found; receipt giữ cleanup INCOMPLETE và execution FAIL.
3. Stream end callback cũ trả `ERR_STREAM_ALREADY_FINISHED` như result thay vì reject.

Nguyên nhân uninstall được đối chiếu code Flutter SDK hiện tại
`packages/flutter_tools/lib/src/drive/drive_service.dart:277-284` và logcat package-removed
09:32:19–20. Không phải GPS hoặc lỗi UI sản phẩm. Không suy đoán OOM để sửa RAM.

Ngoài ra logcat có ANR của `com.google.android.apps.photos`, PID3819, lúc09:31:49.688,
reason failed-to-complete-startup. Giữ nguyên như DATA_OR_ENV_FAILURE chưa triage đầy đủ;
không claim zero ANR toàn interval hoặc bỏ qua vì khác package PawMate.

## Sửa local đã kiểm chứng

- `collectCheckpoints` dừng đọc app ngay sau đủ expected ACK; sau đó chờ terminal driver
  riêng có deadline. Missing packet/ADB failure trước hoàn tất vẫn fail.
- Stop-owned xử lý race bằng fresh PID absence, không bỏ qua lỗi nếu process vẫn sống,
  không kill PID tái sử dụng. Wait-close vẫn là cleanup step riêng có timeout.
- Flush stream nhận biết already-finished; write/final callback error phải reject.
- Controlled counterfactual post-ACK và exit-race đều RED exit1 đúng lỗi; bản sửa GREEN
  exit0 với10 tests. Đây là LOCAL proof, **chưa revalidate bản sửa trên device**.
  Existing31 checkpoint +15 runtime-guard tests cũng PASS trong lượt này.
- Giữ r4 stop receipt và mọi first failure. Không rebuild/retry r5 để lấy xanh; contract
  r5 cho phép một build, zero build repairs và một entry diagnostic. Không tự reset budget.
- LSP TypeScript không được cài; dùng Node syntax/tests. Không cài toolchain để xử lý thông báo LSP.

## Cleanup thực tế và giới hạn provenance

`RestoreStop` exit0: setting/display restore và readback; owned PID/start/executable/command
được kiểm tra; PID/serial/ports biến mất; AVD config hash không đổi, shared ADB được giữ.
Đây là cleanup thiết bị PASS riêng; không ghi đè writer-finalization INCOMPLETE của native run.

APK/mobile inputs đã pin trước run. Runner host được sửa sau first failure; pin mã host hiện
tại chỉ đại diện bản sửa local, không hồi tố làm pre-dispatch script fingerprint cho r5.
Không full Flutter regression/coverage/dependency audit mới vì chỉ sửa QA host scripts;
không claim các gate này đã chạy. Không claim media/TalkBack acceptance hoặc live API/GPS.

## Công việc còn thiếu, theo thứ tự

1. T003: hoàn tất7 entry/action recipes, collector/video/input readiness trên actual flows,
   artifact-level validation và native revalidation của lifecycle đã sửa trong tranche phù hợp.
2. T004: targeted captures23 standard rows và8 stress, severity triage Back/status-bar.
   Classification W1 vẫn giữ nguyên55PASS/23CAPTURE_REQUIRED/10FAIL trên88 rows;
   receipt mới của DT08 không âm thầm sửa denominator hay lịch sử.
3. T005:5 native permission/recovery cases; T006:7 TalkBack journeys.
4. T007: diagnostics coverage theo từng interval, giữ ANR môi trường và chỉ rerun subset cần thiết.
5. T999: acceptance và provenance/cleanup validators đều đạt mới đóng Day122.

Không mở Day123; không sửa production để né các bước TEST hoặc severity chưa chốt.
Evidence root: `output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5/`.
