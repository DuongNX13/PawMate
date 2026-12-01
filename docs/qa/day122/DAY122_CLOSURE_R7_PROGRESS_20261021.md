# Day122 — R7: mounted-stage và metric transport wiring

Ngày 21/10/2026. **Day122 BLOCKED; Day123 NOT_STARTED.** T003/W2 vẫn active.
Phạm vi lượt này: QA local, không build APK, không khởi động emulator và không ghi cloud.
Không phải Android/TalkBack acceptance, full-app regression hoặc independent review.

## Đã triển khai và kiểm chứng

- Catalog chung bảy journey / **41 checkpoint**: route owner thực đang mounted, màn/modal
  đang ở foreground, screen/key chính xác, thứ tự stage và đủ số đo view.
- Cả bảy pump dùng chung callback khôi phục metrics trước thao tác. Lớp native-render
  entry mới reset physical size, DPR, padding, view padding và IME insets; ở mỗi stage
  đối chiếu `tester.view` với `PlatformDispatcher`. **Entry chưa build/chạy Android**.
- Context checkpoint không được ghi đè run ID hoặc các trường transport dành riêng.
  Packet mới ghi `proof_scope`, `input_method`, `talkback_acceptance:false`, mounted route,
  foreground status và metrics. Tên ID `ANDROID-REHEARSAL-*` không biến widget input thành
  TalkBack, native IME hay system Back proof.
- Host contract riêng kiểm tra route, overlay key, sequence, run/APK/source, font/viewport,
  PNG header dimensions, native-IME metadata và metrics readback do caller cung cấp.
  Reject thiếu PNG, stage trùng/thiếu, thiếu metrics theo stage hoặc claim live/TalkBack sai.
  Contract không tự sinh readback Android độc lập và không giải mã pixels để nghiệm thu.
- Đối chiếu **41 callback thực của Flutter local** với host catalog: PASS. Không chỉ đếm
  các row khai báo tĩnh. Fixture430×932, DPR2, padding top24/bottom34 logical, font1.0.
- **32/32 Flutter focused tests PASS**, exit0: 8 recipe +14 journey viewport +10 stage/guard.
  Analyze bảy file QA exit0, không có issue.
- **84/84 Node tests PASS**, skipped0, exit0. Node all-imported-files coverage:
  line87.22%, branch92.37%, function74.07%; riêng `journey-contract.mjs` đạt100/100/100.
- **852 protected files không đổi**, fingerprint
  `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.
  R5/R6 manifest hashes giữ nguyên; R5 runtime FAIL và budget đã đóng không bị reset.

## RED/GREEN và first failures

Hai counterfactual chạy trên cùng hash Dart QA cuối:

1. `D122_MUTATE_STAGE_METRICS=true`: exit1, đúng7 journey FAIL do callback không khôi phục
   metrics;3 test khác PASS. Có đúng7 thông báo oracle dự kiến, không phải compile failure.
2. `D122_MUTATE_OVERLAY_KEY=true`: exit1, đúng2 journey Vet/Health FAIL vì không tìm thấy
   review/reminder modal;8 test khác PASS. Mutation phục hồi lỗi `ValueKey<String?>`
   khác runtime generic với `ValueKey<String>` của production.
3. Bỏ mutation:32/32 PASS, analyze0. Không đổi expected theo actual để lấy xanh.

First failures và correction được giữ riêng, không ghi đè:

- Map checkpoint suy luận thành `Map<String,Object>` không nhận context nullable:
  khai báo tường minh `Map<String,Object?>`; analyze sau correction PASS.
- Locator nullable generic: đọc source key và stage thực, sửa QA locator thành
  `ValueKey<String>(key!)`; không đổi key production.
- Test negative gọi `expectLater` khi `tester.pump` còn guarded: test harness async conflict,
  sửa bằng await capture rồi assert lỗi bắt được; guard vẫn phải từ chối metadata giả.
- Một lệnh Node gọi từ mobile root thay vì repository root: `MODULE_NOT_FOUND`, trước khi
  runner/Flutter dispatch. Command correction từ repo root có receipt RED thật. Không
  dùng lỗi command này làm counterfactual thành công.
- Self-check sau verifier đầu bổ sung reject thiếu PNG/fixture boundary; kết quả Node82
  trước đó là intermediate. Final Node84 nằm trong `local-verification-c1.json`; không
  ghi đè manifest/receipt cũ hoặc dùng input pins intermediate làm final-source proof.

## Giới hạn quality gates và proof

- Focused Flutter LCOV6.023/13.772 =43.7337% production-lib lines được tập test này gọi.
  **Không phải full-app ≥80%, không đo coverage module integration QA**. Không dùng làm
  full-app completion hoặc thay full-suite/gate lịch sử.
- Không build APK mới trong R7. QA APK R5 không chứa entry/journeys mới, nên không được
  dùng làm bằng chứng rằng41 stage mới đã chạy Android. Font2/stress/native IME/Back còn thiếu.
- Host execution adapter cho entry mới và readback native metrics/insets theo checkpoint
  **chưa nối xong**. Host validator đã có nhưng positive Node fixture chỉ là dữ liệu tổng hợp.
- Không có PNG native mới hoặc review visual mới. PNG-header test fixture không phải ảnh
  giải mã được, không chứng minh pixel quality. Không contact-sheet/OCR thay original review.
- Không chạy dependency audit, full build, full suite, CI, complexity tool hay live backend:
  lượt này không đổi production/dependencies/toolchain và chỉ được phép local QA wiring.
  TypeScript LSP vẫn chưa cài; không claim LSP PASS hoặc cài thêm công cụ để né giới hạn.
- `adb devices -l` read-only xác nhận serial5556 vắng mặt; R7 không đổi device settings,
  permissions/network hoặc tạo process emulator. Đây không phải một native cleanup run mới.
- Secret scan trước seal chỉ là pattern credential hữu hạn trên artifact local, không phải
  full PII audit; không upload evidence.

## Việc còn thiếu để đóng Day122

1. Nối host execution adapter với entry mới, metrics readback độc lập và artifact identity;
   chưa mở lại nhánh/budget R5 đã đóng.
2. Hoàn thiện binding collector/input/video; genuine native IME, system Back và7 TalkBack journeys.
3. Native capture bổ sung23 standard rows và8 stress dispositions; triage visual findings,
   đặc biệt Back/status-bar overlap, theo severity contract; không sửa UI trong TEST lane.
4. Năm native permission/recovery cases và diagnostic intervals đầy đủ.
5. Full acceptance, provenance và cleanup validators đạt điều kiện gốc mới chuyển Day123.

W1 lịch sử88 standard đã phân loại55PASS/23CAPTURE_REQUIRED/10FAIL giữ nguyên. Local checks
mới không cộng thành native accepted rows hoặc TalkBack PASS. Không sửa gate Day122 để lấy xanh.

## Lệnh và artifact chính

```text
D122_LOCAL_TRANCHE=r7 node scripts/qa/day122-closure/local-journey.mjs stage-final-metrics-red 1 test --no-pub --dart-define=D122_MUTATE_STAGE_METRICS=true test/qa/day122_closure_stage_test.dart --reporter=expanded
D122_LOCAL_TRANCHE=r7 node scripts/qa/day122-closure/local-journey.mjs stage-final-overlay-red 1 test --no-pub --dart-define=D122_MUTATE_OVERLAY_KEY=true test/qa/day122_closure_stage_test.dart --reporter=expanded
D122_LOCAL_TRANCHE=r7 node scripts/qa/day122-closure/local-journey.mjs final-combined-green 0 test --no-pub --coverage --coverage-path=../output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r7/local/coverage/lcov.info test/qa/day122_closure_recipe_test.dart test/qa/day122_closure_journey_test.dart test/qa/day122_closure_stage_test.dart --reporter=expanded
node scripts/qa/day122-closure/verify-r7.mjs final
node scripts/qa/day122-closure/verify-r7.mjs seal
```

Các tên receipt đã tồn tại là immutable, không chạy lại để overwrite. PowerShell cần dùng
`$env:D122_LOCAL_TRANCHE='r7'` trước lệnh Node; dòng trên mô tả environment contract.
Evidence root: `output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r7/`.
Final local verification: `local-verification-c1.json`; publication chỉ `PASS_LOCAL_MANIFEST_ONLY`.

Retrospective: metric, foreground và identity guards đã được đưa vào test/code thay vì thêm
rule chung trùng lặp; giữ ranh giới local/native và first-failure theo rule hiện hành.
