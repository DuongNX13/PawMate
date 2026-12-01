# Day122 — R6: seven-flow local action readiness

Ngày: 21/10/2026. **Day122 BLOCKED; Day123 NOT_STARTED.** T003/W2 vẫn active.
Đây là tiến độ QA cục bộ, không phải Android/TalkBack acceptance hoặc independent review.

## Kết quả đã xác minh

- Thêm `day122_closure_journeys.dart`, test tương ứng và runner local có lock độc quyền,
  log stdout/stderr riêng, receipt không ghi đè, source check trước/sau từng lệnh.
- Bảy luồng dùng production widgets với QA routes/providers, hai viewport360×800 và430×932,
  font1.0: **14/14 journey tests PASS**. Có kiểm tra route/screen, state và outcome;
  callback kiểm tra không trùng stage và không có Flutter overflow ở các stage đã thực thi.
- Cùng8 recipe tests cũ: **22/22 PASS**, exit0. Analyze bốn file QA exit0, no issues.
- **56/56 Node harness tests PASS**, exit0, skipped0. Node coverage có trong log:
  all-files line81.23%, branch89.09%, function68.89%; đây là tập module local được test,
  không phải coverage toàn app hoặc coverage native.
- 852 file được bảo vệ khớp fingerprint
  `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.
  Không sửa production UI/lib/assets/router/flags/backend/lockfile/SRS; không gọi Supabase.

## Các luồng và oracle local

| Journey | Hành vi đã chạy trên widget production | Chưa chứng minh |
|---|---|---|
| TB-AUTH | Onboarding: empty/validation → Register; CTA disabled/enabled; API rejection giữ form | Android IME, TalkBack focus/action, OTP/backend thật |
| TB-HOME-PET | Chọn Bắp → đúng Pet Detail/ID → Back về Home giữ selected Bắp | System Back và focus trả về bằng TalkBack |
| TB-VET | Permission fixture denied → list → clinic detail → review sheet empty → đóng/Back; fixture granted trả đúng tọa độ | System permission/GPS, tile/network thật; map canvas local là placeholder |
| TB-HEALTH | Timeline → calendar → editor; clear default title → synthetic API validation; save và cancel-no-write | Native IME/Back, server validation; không gọi API error là client validation |
| TB-NOTIFICATIONS | Error → Retry → empty; settings/Back; list item mark-read → calendar | Live notification delivery và native accessibility |
| TB-RESCUE | Expand/collapse; marker → selected card → đúng case detail → Back giữ selection → close card | Native gestures, map network, TalkBack shield/labels/focus |
| TB-ADOPTION-CHAT | Detail → deck/filter → My Requests → Chat; quick reply/send; compose/send; Back về deck | Native keyboard/TalkBack action, live backend send |

Route trung gian bám code hiện hành; không tự tạo nút Detail→My Requests không tồn tại.
Fixture send/save/mark-read có assert kết quả và số lần gọi, nhưng vẫn là fixture.
`tester.tap`, `enterText`, router/Navigator pop hoặc test-keyboard hide **không** là proof
TalkBack, Android IME hoặc system Back.

## Counterfactual và first failures

Trên cùng hash QA source cuối, giữ hai controlled RED riêng:

1. Bỏ thao tác chọn marker: exit1, đúng hai Rescue viewport FAIL vì thiếu
   `rescue-selected-case-card`,12 tests khác PASS.
2. Cố ý chọn Mochi thay Bắp: exit1, đúng hai Home/Pet viewport FAIL vì actual ID
   `mochi` khác expected `bap`,12 tests khác PASS.
3. Bỏ mutation:22 tests PASS exit0; analyze exit0. Không sửa expected để lấy xanh.

Các lỗi QA trong quá trình xây recipe được giữ nguyên stdout/stderr/receipt:
đọc root-router URI sau imperative push thay vì mounted route; semantics dispose quá muộn;
giả định reminder title rỗng trong khi sản phẩm seed mặc định; sai tên constructor Vet;
Back header bị lazy-scroll ra ngoài tree; await hàm hide trả void; hai lint thiếu braces.
Correction dựa trên source/live widget state: kiểm tra mounted route, dispose trong finally,
clear title tường minh, dùng đúng constructor, scroll đúng owner về đầu, bỏ await và thêm braces.
Các class này khác nhau; không coi test compile failure là RED chứng minh sản phẩm.

## Coverage, provenance và giới hạn

- Flutter focused LCOV:6.023/13.772 lines =43.7337% của các production lib files được
  tập test này đưa vào coverage. **Không đạt claim full-app ≥80%**, không phải coverage
  QA recipe module, không dùng thay kết quả full-suite Day121. Không có full-app rerun mới.
- Không build APK mới, không boot emulator, không thay settings/permission/device data.
  `adb devices -l` read-only xác nhận serial5556 vắng mặt. Không claim một lần restore
  settings mới; R5 cleanup device PASS và writer-finalization INCOMPLETE giữ riêng.
- R5 manifest SHA giữ nguyên
  `9bf63466153b3a08823118ed45111a717743ae1316c33a546458a94d0f2913a4`.
  R5 runtime FAIL, ANR Google Photos và budget đã đóng không bị ghi đè/reset.
- R5 APK chỉ chứa entry cũ DT01/DT02/DT08, không chứa bảy recipe mới. Không dùng APK đó
  để claim các luồng mới đã chạy trên Android. Native revalidation host correction vẫn NOT_RUN.
- LSP TypeScript chưa cài; dùng Node syntax/tests, không cài toolchain. Không claim LSP PASS.
- Không dependency/toolchain/product change; không chạy lại dependency audit/backend/full build.
  Chưa nghiệm thu font2.0, native metrics, stress320×568, edge-to-edge, keyboard hoặc pixels.

## Bằng chứng và lệnh cuối

Evidence root: `output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r6/`.
`local-verification.json` tách local readiness khỏi acceptance BLOCKED.
`manifest.json` và `publication-validation.json` chỉ seal bằng chứng local, không là gate Android.

```text
node scripts/qa/day122-closure/local-journey.mjs seven-journeys-locked-selection-red 1 test --no-pub --dart-define=D122_MUTATE_JOURNEY_SELECTION=true test/qa/day122_closure_journey_test.dart
node scripts/qa/day122-closure/local-journey.mjs seven-journeys-locked-pet-red 1 test --no-pub --dart-define=D122_MUTATE_JOURNEY_PET=true test/qa/day122_closure_journey_test.dart
node scripts/qa/day122-closure/local-journey.mjs seven-journeys-locked-green 0 test --no-pub --coverage --coverage-path=../output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r6/local/coverage/lcov.info test/qa/day122_closure_journey_test.dart test/qa/day122_closure_recipe_test.dart
node scripts/qa/day122-closure/local-journey.mjs seven-journeys-final-analyze-c1 0 analyze --no-pub integration_test/day122_closure_journeys.dart integration_test/day122_closure_recipes.dart test/qa/day122_closure_journey_test.dart test/qa/day122_closure_recipe_test.dart
node scripts/qa/day122-closure/verify-r6.mjs
```

## Phần còn lại, không đổi denominator

1. T003: nối bảy actual entries với native metrics/checkpoint transport và collector/input/video
   artifact binding; khóa một tranche hợp lệ mới trước device, không retry R5 đã hết budget.
2. T004:23 standard missing-capture rows và8 stress cần proof; triage Back/status-bar bằng
   native action/severity. W1 vẫn55PASS/23CAPTURE_REQUIRED/10FAIL trên88 rows, lịch sử không đổi.
3. T005:5 native permission/recovery cases. T006:7 genuine TalkBack journeys vẫn chưa accepted.
4. T007: complete diagnostic intervals, ANR môi trường phải được triage, không claim zero ANR.
5. T999:113 responsive rows +7TalkBack và supplemental system evidence, no P0/P1,
   acceptance/provenance/cleanup validators đều PASS mới đóng Day122 và mở Day123.

Retrospective: không thêm rule mới; yêu cầu có sẵn đã bao phủ việc giữ first failures,
đối chiếu mounted route, phân biệt local/native và không reset budget. Bổ sung deterministic
counterfactuals thay vì thêm hướng dẫn trùng lặp.
