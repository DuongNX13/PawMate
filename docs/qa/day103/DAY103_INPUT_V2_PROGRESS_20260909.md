# Day103 — Input evidence v2: PARTIAL / addendum BLOCKED

## Kết quả được xác minh

Run: `closure-20260909-1010-r3`. User đã duyệt triển khai plan09/09 và tiếp tục. Production service/picker, lockfile, bảy protected paths và gate gốc không đổi. Day104/105 chưa bắt đầu.

- Collector cleanup đã tách listener/drain/disconnect/join/close, không bỏ qua các bước sau khi một bước lỗi. Java compile/dex/jar exit0. Counterfactual single-try exit1; bản sửa exit0. Đây là unit harness proof, chưa chứng minh mọi lỗi Android writer thực tế.
- Native QA fixture được build và cài trong package riêng `com.pawmate.qa.inputfixture`; không đưa vào PawMate APK.
- Candidate input dùng emulator-console hardware events. Kernel getevent ghi MT tracking/coordinates/pressure và SYN; Activity nhận DOWN/UP với source20482, tool_type1 (finger), tọa độ540/344.97. Không suy toolType từ capability tổng hợp.
- TalkBack15.0.0.639625893: swipe lần1 đưa focus từ heading tới COUNTER:0; swipe lần2 tới Canary one. Double-tap ở tọa độ ngoài button vẫn kích hoạt Canary one đúng một lần, counter0→1. XML và app log khớp. Collector không chạy liên tục trong các gesture này; có snapshot giữa các bước.
- Hardware KEY_BACK không tác động ở touch device này. Đã dùng đúng một correction: cùng driver, gesture down-then-left của TalkBack. XML sau correction trở về Native fixture launcher. Không đổi product.
- Video native-collector-off decode exit0,64frames,45.176s. Chưa review toàn bộ video/segment và chưa có full three-control OFF/ON comparison. Không gọi đây là full canary PASS.
- Matcher runner cũ tìm `TalkBackService` trong dòng bound nhưng Android trả `Service[label=TalkBack,...]`. Đối chứng trên raw dumpsys: old=false,new=true,empty rejected. Đã sửa kiểm tra bound kèm component configured.

## Lỗi harness và giới hạn còn lại

Hai preflight native-collector-on/native-collector-on-ready kết thúc trước action vì matcher sai; giữ nguyên first failures. Chuỗi chạy có nhiều API/tool-call latency và thời gian continuity; budget là wall-clock, không trừ thời gian này để tự mở rộng quyền.

Trên continuation, emulator/recorder trước không còn chạy. Không biết nguyên nhân process dừng; không suy là product crash. Resume đúng clone/cấu hình đã sở hữu. Preflight budget gặp PowerShell ConvertFrom-Json tự đổi ISO string thành DateTime, rồi Parse mất UTC offset: đã sửa `-DateKind String`. Không thay deadline.

Budget bắt đầu03:14:07Z, kết thúc04:14:07Z. Khi xác minh lại04:15:01Z đã hết; không dispatch gesture mới. Resume emulator chỉ dùng cho cleanup. Driver gesture correction đã dùng1/1; không có quyền lặp thêm input experiment trong tranche này.

## Trạng thái các bước plan

| Bước | Trạng thái thực tế |
| --- | --- |
| Deviation và baseline | Đã ghi; before/dirty/APK/gate hashes lưu |
| Collector cleanup | Unit red/green + Android snapshot chạy được; event-writer fault injection còn thiếu |
| Input native | Partial: focus→off-target activation và Back được quan sát |
| Native collector ON, Flutter OFF/ON | Chưa hoàn tất; không PASS |
| Runner state machine | Đã viết nhưng chưa behavioral acceptance; timeout/worker cleanup cần review tiếp |
| Acceptance/provenance validators đầy đủ | Chưa triển khai xong; acceptance.mjs cũ không đủ dùng đóng gate |
| Final15-case matrix | NOT_RUN trong run này |
| Cleanup tranche | PASS, không phải final Day103 provenance PASS |

## Cleanup được kiểm tra

`tranche-cleanup.json`: phục hồi đúng settings trước run (TalkBack ban đầu ON, không hard-code OFF); gỡ native fixture; trả collector jar cũ; dừng serial5556; originalAVD hashes và11protected/baseline hashes khớp; P: absent. Đây không xác nhận rollback lịch sử07/09 hoặc full final evidence writer/PII validator.

## Tiếp theo cần quyết định

Không tiếp tục mở recorder/canary vô hạn. Input đã có hướng hoạt động nhưng contract60phút đã hết trước đối chứng còn lại. Có thể hoàn thiện validator/runner bằng deterministic tests riêng; muốn thử device tiếp phải duyệt tranche mới có phạm vi hẹp: native3-controls OFF/ON và Flutter3-controls OFF/ON trên cùng driver, không đổi thêm phương thức. Hoặc chuyển thiết bị thật/operator với scope proof được duyệt. Chưa có cơ sở tự chuyển Day104.

## Evidence

- [Run và baseline](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/run.json>)
- [Cleanup red](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/collector-build/red-cleanup-single-try.result.json>) và [green](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/collector-build/green-cleanup.result.json>)
- [Kernel input](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/native-open-raw.txt>), [app log](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/native-off-app-log.txt>)
- [Focus Canary one](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/native-off-after-swipe2/device/screen.xml>), [counter1](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/native-off-after-double/device/screen.xml>), [Back](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/native-off-back-corrected/device/screen.xml>)
- [Matcher regression](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/service-matcher-red-green.json>)
- [Cleanup tranche](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1010-r3/tranche-cleanup.json>)

Nguồn kỹ thuật: [Android emulator console](https://developer.android.com/studio/run/emulator-console?hl=en), [TalkBack gestures](https://support.google.com/accessibility/android/answer/6151827?hl=en). Runtime input range lấy từ device thực tế, không lấy ví dụ Pixel Fold trong tài liệu.

## Cập nhật 13:51 ngày 09/09 — tranche 30 phút: BLOCKED

User duyệt thêm30phút chỉ đối chứng native/Flutter collector OFF/ON, không đổi driver/production. Run `closure-20260909-1203-r3`, deadline05:32:44Z. Không có gesture nào sau deadline.

- Native launcher setup: swipe tới counter, swipe tới Open native canary, double-tap mở canary;3machine oracles khớp. Video119frames/64.871s giải mã được. Đây không phải full3-control canary.
- Recorder lần đầu không cung cấp frame giải mã được từ MKV đang ghi trong15s. Thêm encoder repeat-previous-frame-after và intra-frame là một correction chỉ recording; setup sau đó qua. Khi chạy full native OFF, cùng lỗi readiness tái diễn, `actions_attempted=0`. Dừng failure class, không đổi driver hoặc tiếp tục retry. Video hoàn tất của lượt thất bại vẫn hợp lệ44frames/65.140s; chứng minh kiểm tra live-file không tin cậy, không chứng minh recorder mất toàn bộ video.
- Collector ON/Flutter comparison và final15 chưa chạy. Không quy lỗi này cho product hoặc TalkBack.
- Acceptance validator trước sửa chấp nhận JSON như video/XML. Regression thực sự đỏ exit1 trước sửa, xanh exit0 sau sửa. Nay kiểm tra container, decode/probe video, parse XML.14tests qua, gồm cả media/XML thật hợp lệ; chưa hoàn tất tương quan case/time/action và không claim validator final acceptance đầy đủ.
- 13:49 continuation: không còn emulator/scrcpy/qemu, chưa rõ nguyên nhân dừng. Audit xác nhận originalAVD và11protected hashes không đổi, không P:. Không xác minh được restore settings/collector hoặc uninstall fixture khi device offline. Backup collector của lượt này0bytes: thêm guard fail-closed trước overwrite cho lượt tương lai; không dùng backup0bytes để claim rollback.
- Không sửa production service/picker, lockfile, router, navigation,flags hoặc gate gốc. Day104/105 NOT_STARTED.

Điểm cần xử lý tiếp: recorder readiness phải dựa trên frame của stream capture hiện tại, không dựa vào MKV chưa flush; cần kiểm chứng riêng điều kiện màn hình đứng yên trước khi dùng lại canary. Không mở vòng input mới hoặc tự đổi công cụ sau failure tái diễn. Cleanup clone cần phiên được kiểm soát riêng; không được ghi PASS từ việc process đã biến mất.

Evidence: [Stopped audit](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1203-r3/stopped-comparison-audit.json>), [native OFF failure](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1203-r3/native-off/result.json>), [regression red](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1203-r3/acceptance-types-red.json>), [regression green](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260909-1203-r3/acceptance-types-green.json>).

Recording correction reference: [Android MediaFormat](https://developer.android.com/reference/android/media/MediaFormat#KEY_REPEAT_PREVIOUS_FRAME_AFTER). API repeats a previous surface frame once; it is not proof of continuous muxer flushing or current-stream readiness.
