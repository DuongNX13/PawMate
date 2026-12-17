# Day122 — R4 / W2 progress

## Quyết định

Day122 **BLOCKED**, T003/W2 còn active; Day123 **NOT_STARTED**. Báo cáo này
không thay gate lịch sử và không phải nghiệm thu Android hoàn tất.

## Đã hoàn tất trong W2

- Recipe Report Review nhắm đúng descendant PawMateButton, restore native
  metrics trước thao tác và bắt buộc sheet/key/title xuất hiện. Mở sheet không
  được publish dữ liệu. Hai viewport đã qua widget test.
- Pet Detail/Edit dùng fixture ảnh Golden sẵn có, khớp species/breed; không sửa
  asset hoặc fixture lịch sử. Bốn test bind ảnh qua ở360/430.
- Cuộn chọn đúng owning Scrollable. Bổ sung sweep từng viewport có overlap30%,
  tối đa60 checkpoint, giữ state khi lazy list recycle, không kéo background.
- Validator có31 positive/negative tests: run/case/screen/APK/source/stage,
  foreground modal, thời gian/viewport; focus/action/outcome/video/service;
  diagnostic interval và restore settings/permission/network.
- Counterfactual RED→GREEN giữ riêng: guard cũ chấp nhận đúng packet DT08 chụp
  nhầm form; fixture mèo cũ làm4 test đỏ; first-scrollable làm test nested đỏ.
- Bản QA cuối:8 widget tests PASS và analyze sạch. Đây là local proof, không
  chứng minh TalkBack, permission, media authenticity hay visual acceptance.

## Canary Android — không đạt, first failures giữ nguyên

1. Boot wrapper Windows PowerShell5 đã ngắt polling khi ADB còn offline. Một
   correction tách stdout/stderr và kiểm tra exit+boot property; setup đạt.
2. Driver dispatch đầu exit64 do quote cả verb `drive`. Một correction dùng
   đường dẫn APK relative đã xác minh hash; command tiếp theo launch được app.
3. APK QA `b55e46a88db59d7fc3f391f92118f49bba9aaadd87dd8831256393477d32a62c`
   cài đặt đúng hash nhưng thiếu AssetManifest.bin:603 ZIP entries,3 assets.
   setUpAll fail trước khi mount màn; **0 checkpoint/0 visual PASS mới**.
   QA r3 lịch sử có652 entries,55 assets,1 AssetManifest.
4. Một correction build qua alias D:/mp/PawMate/mobile (Node realpath trỏ đúng
   worktree) thất bại ở `:app:compressDebugAssets`: kernel_blob.bin.jar đã có
   entry, cannot overwrite. Không kết luận nguyên nhân sâu là path spacing:
   alias build chưa thành công để kiểm chứng giả thuyết đó.
5. Finalizer attempt2 còn lỗi: taskkill exit128 trong finally làm thiếu runtime
   receipt cuối. Raw driver/logcat được giữ; không coi dòng driver “All tests
   passed” là PASS vì app report rõ `Some tests failed` trước đó.

**Nhánh build/native dừng sau correction theo plan.** Không clean/delete cache,
không nâng SDK/driver, không sửa pubspec/Gradle/production, không thử lại để lấy
xanh. APK QA đã pin chỉ là artifact của lần build lỗi, không dùng làm candidate
nghiệm thu. Source recipe sau đó đã đổi thêm sweep nên cũng cần APK mới trước
bất kỳ device execution tương ứng trong tương lai.

## Integrity và cleanup

- Recheck852 baseline files: fingerprint vẫn
  `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.
- Chỉ thêm QA files trong allowlist, scripts/evidence/report; không sửa
  production/navigation/icon/backend/flags/lockfile hoặc r1/r2/r3.
- DeviceCanary RestoreStop PASS: settings/display restore+readback; emulator
  PID/start time/executable/command/serial kiểm chứng; PID/serial/ports biến mất;
  AVD config hash không đổi. Shared ADB được giữ. Không có emulator đang chạy.
- Không gọi cloud/Supabase, model/API/imagegen; không delegation.

## Coverage còn thiếu và bước kế tiếp

W1 classified88/88:55 static PASS,23 CAPTURE_REQUIRED,10 FAIL. Chưa thay đổi
các disposition từ canary này. Tám stress chưa đủ review,7 TalkBack journeys
chưa accepted,5 native permission cases chưa chạy. W2 chưa hoàn thành:
seven-flow entry/action wiring, driver/collector readiness, artifact-level
validation và finalizer failure-safe còn thiếu. Không đóng W2 bằng31 local
tests hoặc8 widget tests.

Tiếp tục phần local độc lập: hoàn thiện target recipes và validator artifact
refs, sửa finalizer để luôn lưu failure/cleanup receipt. Nhánh build cần xử lý
generated compressed-assets cache trong một phạm vi khôi phục được khóa riêng
trước lượt native mới; không tự reset correction budget hay xóa thư mục từ báo
cáo này. Giữ nguyên Day122 TEST-only và Day123 NOT_STARTED.

## Evidence

- R4 `visual/receipt-11.json`, `w2-progress-01.json`.
- R4 `local/guard-counterfactual-red*`, `guard-green*`,
  `pet-counterfactual-red*`, `scroll-counterfactual-red*`.
- R4 `local/sweep-complete-green*`, `sweep-complete-analyze*`.
- R4 `local/dt08-qa-build*`, `dt08-qa-build-asset-correction*`.
- R4 `device-canary/`: immutable APK, installed hash, first failures,
  attempt-2 driver/logcat, restore.json, cleanup.json.

Self-check trực tiếp của PM, không phải independent review. Không claim full
regression/coverage/dependency audit; production/dependency không đổi.

## Bổ sung W2 — APK preflight và failure-safe receipt

- Thêm ZIP preflight chỉ đọc bộ nhớ, không extract APK: kiểm tra central/local
  header, missing/empty/duplicate/unsafe entry, bounded decompression và hash
  nguồn cho các ảnh/icon/font bắt buộc. Đây là packaging proof, không phải app
  runtime hoặc semantics acceptance.
- Đối chiếu APK r3 lịch sử đúng hash:45 asset bắt buộc qua preflight. APK lỗi
  b55e46a8 bị từ chối trước install vì thiếu AssetManifest.bin. Không rebuild
  hoặc khởi động emulator thêm.
- Thêm finalizer thu từng lỗi cleanup độc lập, giữ primary failure, vẫn đi tới
  các bước đóng writer còn lại và lưu receipt. Timeout hoặc lỗi taskkill làm
  cleanup INCOMPLETE, không chuyển thành PASS. Ownership PID/start/exe/command
  được kiểm tra trước termination; không dừng process nếu identity không khớp.
- Controlled restoration của lỗi cũ: APK guard bỏ kiểm tra asset RED exit1;
  throwing-finally/taskkill exit128 RED exit1. Guard mới GREEN exit0:15 tests,
  không skip. Cộng với31 checkpoint tests:46 local tests PASS;8 widget tests và
  analyze trước đó được đối chiếu đúng hash QA inputs, không gọi là chạy mới.
- Coverage của riêng runtime-guards.mjs:100% line/function,97.62% branch.
  Không phải coverage toàn repository; toàn test graph bao gồm import lịch sử
  chỉ68.10% line. Native process-finalizer chưa revalidate trên device.
- Khóa build-branch-stop.json:4 lệnh pin/run/run-correction/build đều bị chặn
  exit1 đúng lý do trước ADB/Flutter. Không có implicit correction-budget reset.
- Recheck852 protected files unchanged; không còn Flutter lock hoặc process
  khớp lane trong live host scan. Không thay device settings trong bổ sung này;
  cleanup device vẫn dựa receipt RestoreStop đã có, không tạo proof Android mới.

Evidence mới: `local/apk-guard-red.json`, `local/finalizer-guard-red.json`,
`local/runtime-guards-green.json`, `local/runtime-wiring-verification.json`.
Verification script exit0, gồm historical-positive packaging, actual-negative
APK,4 stop probes,2 test suites và6 Node syntax checks. T003 tiếp tục active.

LSP TypeScript/Biome không có trên máy nên diagnostics tích hợp unavailable;
không cài hoặc nâng toolchain. Node syntax/test checks ở trên là gate local thực
tế. Không chạy full Flutter regression, dependency audit hay native acceptance
trong bổ sung harness-only không đổi dependency này; không claim các gate đó PASS.

Bước tiếp theo vẫn là khóa một phạm vi phục hồi generated build cache riêng,
giữ bản lỗi và rollback trước mọi cache mutation, rồi mới build APK QA cuối với
preflight mới. Bản sửa finalizer mới chỉ được local counterfactual kiểm chứng;
không retroactively sửa receipt còn thiếu của attempt2 hoặc gắn native PASS.
