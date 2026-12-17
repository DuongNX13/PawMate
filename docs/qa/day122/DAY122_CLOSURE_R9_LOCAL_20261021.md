# Day122 — R9: guard route padding và raster instrumentation

Ngày 21/10/2026. **Day122 BLOCKED; Day123 NOT_STARTED; T003/W2 active.**
Đây là kết quả sửa harness cục bộ, không phải nghiệm thu Android/TalkBack hoặc independent review.

## Đã sửa và kiểm chứng

Guard cũ chỉ kiểm tra `tester.view` đã đổi theo cửa sổ Android. Nó có thể chấp nhận
checkpoint khi `MediaQuery.padding` của route vẫn là layout cũ, trước khi widget
tree nhận frame mới. Regression giữ nguyên yêu cầu: đổi insets mà chưa pump phải
bị từ chối; sau pump mới được chấp nhận. Test chạy trên guard cũ **RED exit1**,
bản sửa **GREEN exit0**. Đây là lỗi readiness của harness, không chứng minh một
lỗi production đã được sửa.

- Ghi padding/viewPadding/viewInsets thực của route, target bounds và bounds của
  AppBar/Back/Close sau pump, không lấy metadata trước capture rồi coi là hiện hành.
- Native QA entry thêm callback `FrameTiming` từ engine, deadline ba giây, để chờ
  raster thuộc frame được yêu cầu. Chưa build hoặc chạy entry mới trên Android.
- Host validator từ chối route padding sai, control ngoài viewport, Back dưới48dp
  hoặc chồng safe area, timing cũ/sai thứ tự và raster frame bị tái sử dụng.
- Các guard mới vẫn trả `visual_acceptance:false` và `talkback_acceptance:false`.
  Metadata đúng không chứng minh nội dung ảnh đúng hoặc thao tác TalkBack thật.

## Kết quả cục bộ

| Kiểm tra | Kết quả |
|---|---|
| Focused Flutter | 36 PASS; 41 stage callbacks có route/control metadata |
| Analyze | Bảy file QA, không issue, exit0 |
| Node | 104 PASS, zero fail/skip; exit0 |
| Coverage Node imported modules | Line88,80%; branch93,45%; function77,42%; không phải full-app coverage |
| Frame-contract module | Line/branch/function100% trong fixture cục bộ |
| JavaScript syntax / PowerShell AST | PASS |
| Protected source | 852 file, fingerprint không đổi |
| Manifest R5/R6/R7/R8 | Hash/byte count không đổi |
| Build/boot/native mới | 0/0/0; không cloud hoặc model/API call |

Lỗi command đầu tiên exit79 vì selector không khớp tên test được giữ riêng dưới
`route-padding-red.json`; **không tính nó là regression RED**. Lượt RED có ý nghĩa
là `route-readiness-red.json`, với assertion guard cũ chấp nhận stale route padding.

Đã kiểm tra boundary khi thiếu `native-authority.json`: build preparation và native
runner đều từ chối trước APK/ADB/emulator setup. Hai lệnh bị từ chối này không phải
hai lần thử native. Contract R9 hiện chỉ cho phép local preparation với budget0.

## Chưa hoàn thành / bước tiếp theo

1. R8 đã hết 1build/1boot và sealed; không retry, không sửa manifest hoặc xóa lỗi cũ.
2. Đường chờ raster, route/control geometry và raw PNG phải được kiểm chứng cùng
   nhau bằng một canary Android có execution contract mới hợp lệ. Yêu cầu giới hạn
   1build/1boot/1journey Home → Pet Detail → Home, không retry, đang chờ trả lời.
   Không suy diễn “tiếp tục” thành reset hard budget đã hết.
3. Cleanup R8 vẫn INCONCLUSIVE vì emulator đã mất trước settings readback. R9 không
   tác động thiết bị; điều này không biến cleanup R8 thành PASS.
4. Denominator vẫn 113 responsive +7 genuine TalkBack; năm permission cases bổ sung.
   W1 vẫn55 static PASS/23 CAPTURE_REQUIRED/10 FAIL trong88row, không được cộng
   36test/104test thành canonical Android PASS. Tám stress, bảy TalkBack, năm native
   permission, visual severity, diagnostics intervals và final validators còn thiếu.

Không chạy mới full-app regression, APK build, dependency audit, CI, native input,
TalkBack hoặc independent review. Không sửa production/API/backend/router/flags,
assets/navigation/shield/lockfile/SRS. Không mở Day123.

## Bằng chứng

- [Local verification](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/local-verification.json>)
- [Regression RED](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/local/route-readiness-red.json>)
- [Regression GREEN](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/local/route-readiness-green.json>)
- [104 Node tests và coverage](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/local/node-final.stdout.log>)
- [Board](<D:/My Playground/PawMate/docs/goals/day122-android-closure/state.yaml>)

Rule retrospective: quy tắc hiện có đã yêu cầu red/green, bounded retry, native
oracle, original-resolution review và cleanup readback. Không thêm rule/memory mới.
