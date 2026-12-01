# Day122 — R8: native-render canary và chẩn đoán safe area

Ngày 21/10/2026. **Day122 BLOCKED; Day123 NOT_STARTED; T003/W2 active.**
Đây là báo cáo tiến độ, không phải nghiệm thu Android/TalkBack hay independent review.

## Kết quả xác nhận

- Một APK QA dùng runtime identity cho bảy journey; không rebuild theo từng journey.
  Build offline exit0, packaging kiểm tra 45 asset bắt buộc; 1.334 input được sao chép
  và hash vào workspace build riêng. Không đổi cache/source production.
- APK: 173.789.977 byte, SHA-256
  `95460892e9f95c022f2596316ccb012d7db0d4358c5ef0ab2c1a31037aa65ba2`.
  Installed APK readback khớp. APK này là QA, không thay production APK.
- Native adapter chạy Home → Pet Detail của Bắp → Home tại 360×800 logical,
  1080×2400 physical, DPR3. Driver exit0; đủ ba request/PNG/ACK, đúng route và
  foreground; mỗi checkpoint có Android window/display/insets readback độc lập.
  PNG gốc được giữ nguyên; không coi việc kích thước/metadata đúng là visual PASS.
- Tám bước đóng driver/logcat/stream/lock đều hoàn tất. Đây chỉ là writer finalization,
  **không phải emulator settings restore**. Logcat bị host chủ động dừng, exit1;
  không dùng kết quả đó để vượt validator yêu cầu diagnostics writer exit0.
- Final focused Flutter **34 PASS**, analyze bảy file QA không issue, Node **90 PASS**,
  skipped0. Node coverage của imported modules: line87,97%, branch92,72%, function75,86%;
  không phải full-app coverage. Parser native metrics line100%, branch95%, function100%.
- 852 protected files giữ nguyên fingerprint
  `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.
  Manifest R5/R6/R7 giữ nguyên. R5 first failure/ANR không bị xóa hoặc đổi verdict.

## Safe area: đã kiểm tra gì, chưa kết luận gì

Ảnh native được mở lại ở original resolution. Pet Detail có biểu hiện header sát
mép trên; Home sau Back đang ở scroll offset khác, ảnh thú cưng đi vào vùng status bar.
Đây là **INCONCLUSIVE**, chưa chứng minh lỗi production hoặc mức độ P1:

1. Packet hiện chứng minh `tester.view` khớp Android system insets, nhưng chưa ghi
   `MediaQuery.padding/viewPadding` của route và bounds của Back tại lần chụp native.
2. Chưa có oracle gắn raster frame hoàn chỉnh với layout/control geometry của packet.
3. Probe local mới cho cả ba stage nhận padding top45,3/bottom24 logical; Back của
   Pet Detail có bounds `(4;49,3)–(52;97,3)`, dưới safe area trong fixture này.
   Probe không tái hiện missing padding ở local, không thay thế Android proof.

Vì vậy không sửa SafeArea hoặc UI production theo phỏng đoán. Probe là diagnostic,
không gọi là regression test đã chứng minh bug fix. Sau build chỉ thêm/format file
QA `day122_closure_stage_test.dart`; source copy dùng build vẫn nguyên hash.
Không claim APK chứa diagnostic mới hoặc toàn bộ working inputs vẫn giống build.

## Emulator mất sau khi phiên bị ngắt

Read-only observation lúc `2026-10-21T06:27:17.0193841Z` xác nhận:

- Serial5556 không còn, PID emulator5868/driver39840/logcat11940 vắng mặt, ports5556/5557
  không có listener; Flutter lock không còn.
- AVD config SHA vẫn `edc2b5cdd4a51cdf0c64fb0836ddc61c3e24063df41acb02b53949f69a9d7844`.
- RestoreStop đã trả exit1 `Owner mismatch; no kill`. Không kill process khác hoặc
  khởi động lại emulator. Không có device để readback settings: **cleanup INCONCLUSIVE**.
- Nguyên nhân emulator thoát chưa được xác định. Không khẳng định thao tác ngắt phiên
  đã gây emulator thoát, hay read-only AVD đồng nghĩa settings đã restore thành công.

R8 đã dùng hết **1 build/1 boot**, một native entry; correction budget0. Không tự
reset budget, tạo run khác để lách giới hạn, hoặc chạy sáu journey còn lại khi canary
chưa được nghiệm thu. Không có cloud, model/API evaluation hoặc thay đổi dependency.

## Diagnostics và yêu cầu còn thiếu

Scan raw logcat không thấy các pattern fatal/ANR/Flutter exception được liệt kê trong
`diagnostic-scan.json`; có một `Binder transaction failure` PID619 được giữ nguyên.
Chưa có đủ device-time/process interval proof và writer exit0, nên strict diagnostics
vẫn NOT_ESTABLISHED, không gọi là toàn hành trình zero-error.

Denominator không đổi: 113 responsive +7 genuine TalkBack; năm system permission
cases là supplemental. W1 88 row đã phân loại55 static PASS/23 CAPTURE_REQUIRED/10 FAIL
vẫn là receipt riêng; ba ảnh canary không được cộng thành ba canonical PASS mới.
Tám stress dispositions, bảy genuine TalkBack, năm permission/recovery, visual severity,
diagnostic gaps và final acceptance/cleanup vẫn chưa đóng.

Bước native tiếp theo cần rất hẹp: ghi route MediaQuery + control bounds cùng
frame handshake ngay trong canary Home/Pet, giữ raw PNG và native readback để phân biệt
capture/harness với product. Cần một execution contract mới hợp lệ sau khi xử lý
cleanup uncertainty; không khởi động lại trong R8 đã hết boot budget. Không làm lại
driver từ đầu, không sửa production trong TEST lane và không mở Day123.

## Bằng chứng và giới hạn kiểm tra

- [Progress validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8/progress-validation.json>)
- [Native runtime receipt](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8/native/tb-home-pet-360/runtime-result.json>)
- [Read-only aftermath](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8/interruption-observation.json>)
- [Local route diagnostic](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8/local/route-media-diagnostic.json>)

`node scripts/qa/day122-closure/verify-r8.mjs` exit0 chỉ xác nhận progress evidence,
protected sources và transport; output ghi acceptance BLOCKED/cleanup INCONCLUSIVE.
Không chạy thêm full-app regression, security dependency audit, CI, independent review,
genuine TalkBack hoặc native IME/system Back trong lượt này. Thiếu TypeScript LSP được
báo rõ; Node syntax/tests được dùng cho kiểm tra thực thi, không cài global toolchain.
Không upload raw evidence; credential scan hữu hạn không phải full PII audit.

Rule retrospective: các rule hiện có về proof scope, original-resolution review,
bounded retry và cleanup readback đã phủ vấn đề; không thêm permanent rule/memory.
