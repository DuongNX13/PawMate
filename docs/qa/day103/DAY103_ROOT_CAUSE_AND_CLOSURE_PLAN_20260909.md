# Day 103 — Vì sao lặp lại nhưng chưa PASS, và hướng đóng dứt điểm

Ngày audit: 09/09/2026. Phạm vi lượt này: đọc source, gate, evidence; chạy kiểm tra validator trong bộ nhớ. Không sửa production, runner, gate, hoặc khởi động lại emulator.

## 1. Kết luận điều hành

**Day 103 gốc đã PASS; addendum Android Revalidation chưa PASS.** Hai kết quả này đã bị gộp trong các thông báo tiến độ, tạo cảm giác toàn bộ Day 103 liên tục thất bại.

Blocker hiện nay chủ yếu thuộc **harness, phương thức thao tác và bộ nghiệm thu chưa hoàn chỉnh**, không phải bằng chứng GPS/picker liên tục hỏng lại. Hai lỗi sản phẩm trước đó — cold GPS và timeout bao trùm thời gian đọc permission — đã có bản sửa/evidence. Chưa có bằng chứng xác định nguyên nhân gốc của việc TalkBack không chuyển focus/kích hoạt khi người dùng dùng chuột trên emulator.

Tôi chịu trách nhiệm về vòng lặp điều phối: đã khởi chạy các phiên thu theo thời gian khi chưa khóa đúng màn và thời điểm hành động; công bố nhiều chỉ số harness xanh nhưng chưa hoàn tất từng điều kiện exit; cập nhật báo cáo nhưng không đồng bộ trạng thái addendum; và để cách thực thi tự động mâu thuẫn với yêu cầu human-only.

## 2. Bằng chứng đã kiểm tra lại

| Hạng mục | Kết luận được chứng minh | Giới hạn |
| --- | --- | --- |
| Gate gốc | D103-EXIT-20260904 = PASS, SHA vẫn 90E2CFECDB393BACD4B4DBC88DD36B8206500A0F3A32359699DD42C8C8EC4ED0 | Không thay cho Android addendum |
| Production service/picker/lockfile | Hash hiện tại khớp baseline r3 | Không có lượt Android mới ngày 09/09 |
| Collector137 | Log PID4151 có IllegalStateException “No active root”, rồi SIG9; lỗi collector đọc root một lần | Không phải bằng chứng thiếu RAM |
| Collector sửa readiness | Nhánh sai package: ROOT_NOT_READY sau5013ms, FINISHED exit2, không timeout host | Chưa chứng minh mọi lỗi writer/watchdog/window đều được xử lý |
| Recorder sau sửa | Video cuối 180.866722s,118frames; collector exit0 | Log chỉ có9 event hệ thống,0 event PawMate; cuối vẫn launcher |
| Test validator | Chạy lại13/13 pass ngày09/09 | Test tổng hợp không phải15 case sản phẩm |
| Runtime ngày09/09 | ADB không có thiết bị; không thấy emulator/qemu/scrcpy process | Không có process không chứng minh rollback ngày07/09 đã hoàn tất |

ADB read-only inventory tự khởi động daemon5037 vì trước đó không chạy. Không khởi động emulator hoặc đổi Android settings trong audit này.

## 3. Nguyên nhân theo mức độ

### A. P1 — Bộ điều phối là timer recorder, chưa phải runner hành trình

[Invoke-Day103HybridCapture.ps1:42](<D:/My Playground/PawMate/scripts/qa/day103/Invoke-Day103HybridCapture.ps1:42>) mở recorder rồi ngay lập tức chạy observer theo thời lượng. `UserReady` chỉ là switch truyền vào; không có tín hiệu bắt đầu bước từ người/operator, không khóa canary screen, không kiểm tra focus trước action, không kết thúc theo counter oracle.

READY trong collector chỉ nghĩa là có root đúng package. Launcher và canary đều cùng package, vì vậy screenshot còn ở launcher vẫn đủ để bắt đầu “canary”. [Day103AccessibilityDump.java:56](<D:/My Playground/PawMate/scripts/qa/day103/Day103AccessibilityDump.java:56>) không kiểm tra danh tính màn.

Hậu quả: cửa sổ60/180giây có thể trôi trước hành động; video tồn tại nhưng không có giá trị chứng minh workflow. Kéo dài timer không giải quyết nguyên nhân này.

### B. P1 — Chưa cô lập được input, TalkBack, Flutter và collector

Chỉ biết click/Back hoạt động khi TalkBack OFF; khi ON không có proof chuyển focus/action. `TOUCHSCREEN | STYLUS` là capability/source tổng hợp, không đủ suy ra mỗi lần nhấn là TOOL_TYPE_STYLUS. TTS lỗi và UpdateLayeredWindowIndirect lỗi cũng chưa được chứng minh gây lỗi cử chỉ.

Đã thay nhiều biến khi sửa recorder (argument transport và no-window); kết quả cuối tốt nhưng chưa đủ kết luận duy nhất một tham số là nguyên nhân. Input override VirtIO cũng chưa có red/green behavioral proof. Không tiếp tục coi các giả thuyết này là kết luận.

Thiếu đối chứng: cùng đường input trên màn Android/native tối giản, sau đó Flutter canary, lần lượt collector OFF/ON. Do thiếu đối chứng, các lượt tiếp tục không xác định được cần sửa app, collector hay emulator.

### C. P1 — Hợp đồng human-only không tương thích mục tiêu tự động hoàn toàn

[acceptance.mjs:36](<D:/My Playground/PawMate/scripts/qa/day103/acceptance.mjs:36>) chỉ chấp nhận `human_native_emulator`. Yêu cầu tự làm từ đầu đến cuối không tự tạo ra cử chỉ người dùng hoặc bỏ được điều kiện này.

Phải chốt deviation về **phương thức input được chấp nhận**, không hạ chuẩn hành vi. Scripted gesture qua input stack có thể là ứng viên nhưng phải được chứng minh trước; trực tiếp ACTION_CLICK/onPressed/semantics action vẫn không được tính là TalkBack gesture proof. Không đổi nhãn automated thành human.

### D. P1 — Validator chưa đủ nghiệm thu hành vi

Audit trong bộ nhớ đã đưa cùng JSON focus event làm cả video/XML/event cho15case, event có case_id UNRELATED và timestamp ngoài testcase; actual ghi “GPS wrong”, expected “GPS correct”, nhưng verdict tự khai PASS. Validator hiện trả PASS.

Đây là bằng chứng lỗ hổng validator, **không phải evidence thật bị sửa**. Hàm hiện tự mô tả là integrity/completeness-only; lỗi nằm ở việc định dùng nó làm đủ điều kiện nghiệm thu hành vi. [acceptance.mjs:15](<D:/My Playground/PawMate/scripts/qa/day103/acceptance.mjs:15>) chỉ kiểm tra chuỗi expected/actual không rỗng; [dòng40](<D:/My Playground/PawMate/scripts/qa/day103/acceptance.mjs:40>) chỉ cần một focus event PawMate, không gắn đúng control/case/thời gian.

Còn thiếu kiểm tra riêng GPS8giây, delayed grant≥30giây, denied-forever flags, live-region, chọn/confirm/cancel, video decode, XML parse và chuỗi focus→action→kết quả. Không thể sửa bằng tăng số test tổng hợp cùng loại.

### E. P2 — Collector và hồ sơ đóng gate chưa hoàn chỉnh

- Cleanup collector nằm trong một try; lỗi drain/write có thể bỏ qua close/disconnect. FINISHED được ghi trước disconnect nên không đại diện cleanup cuối. [Day103AccessibilityDump.java:114](<D:/My Playground/PawMate/scripts/qa/day103/Day103AccessibilityDump.java:114>).
- Snapshot trong observe không khóa lại expected package/window ở cuối. Có thể hữu ích để thu modal, nhưng runner chưa có oracle phân loại window/IME theo bước.
- Test `writer fixture` hiện là exception từ readiness Probe, chưa mô phỏng event writer lỗi thật. Package/modal readiness unit test chỉ nhận null giả lập, chưa chứng minh window filtering Android.
- Addendum JSON vẫn mô tả r2/helper parser-only dù r3 đã có video/collector proof. Chưa có final15-case manifest + acceptance + provenance/cleanup đồng bộ.
- Các lần cập nhật nhiều script/report khiến phát sinh việc bảo trì hồ sơ, trong khi sáu journeys vẫn chưa được thực thi hợp lệ.

## 4. Phương án thay thế đề xuất

Không tiếp tục cùng vòng “bật emulator → nhờ double-click → tăng timeout → thêm báo cáo”. Thực hiện một tranche đóng có điểm dừng rõ, sau khi duyệt phương thức input mới.

### Bước 0 — Khóa hợp đồng và bảng công việc còn thiếu

Tạo deviation `D103-input-evidence-v2` trước triển khai thay đổi phương thức. Giữ nguyên gate gốc, flags/router/backend, GPS8giây và privacy. Một manifest15 hàng duy nhất:9 Android subcase (03a/03b tách riêng) +6 TalkBack. Mỗi hàng có build/source, preconditions, oracle máy đọc, evidence, reviewer và thiếu gì. Không khởi tạo denominator mới ngoài15.

**Đề xuất cho mục tiêu tự động:** cho phép agent điều khiển cử chỉ qua native emulator/Android input stack sau khi driver được kiểm chứng, ghi đúng `automated_native_gesture`; cấm gọi thẳng ACTION_CLICK hoặc hàm app để thay cho TalkBack action. Đây là đề xuất chưa triển khai, không cam kết driver chắc chắn tương thích.

Nếu giữ human-only, cần một phiên operator có đồng bộ START/DONE; không thể cam kết tự động100%. Nếu emulator không đạt preflight trong giới hạn, phương án thực tế là Android thiết bị thật/operator; việc này cần cho phép đổi phạm vi proof, không lặng lẽ thay emulator.

### Bước 1 — Khóa input trước mọi test sản phẩm

Ngân sách điều tra mới đề xuất tối đa60phút, một driver/cấu hình ứng viên và tối đa một correction theo evidence; không lặp lại các thử nghiệm cũ không có giả thuyết mới.

1. QA-only touch diagnostic ghi DOWN/MOVE/UP, source, toolType, pointerCount, timestamps; không sửa production. Đồng thời lưu input device metadata và TalkBack verbose/developer diagnostics có rollback.
2. Chạy trên native Android/system control trước, rồi Flutter canary; collector OFF rồi ON. Mỗi lượt có expected control, focus/action counter và video cùng khoảng thời gian.
3. Input có DOWN/UP nhưng không có touch-exploration/gesture: điều tra input/TalkBack. Native đạt mà Flutter không đạt: điều tra Flutter semantic/input bridge. Chỉ OFF đạt nhưng ON hỏng: điều tra collector interference. Không có raw input: driver/window chưa đạt, không sửa app.
4. Chỉ PASS khi swipe đổi focus đúng thứ tự, double-tap kích hoạt **control đang focus** đúng một lần và Back đúng. Không dùng số event hoặc input-injected=true làm oracle.

Nếu không đạt: dừng lane emulator với input-preflight BLOCKED và chuyển phương án thiết bị/operator đã được duyệt; không tốn thêm lượt matrix trên input hỏng.

### Bước 2 — Sửa runner thành state machine

`PREPARED → CAPTURE_READY → ACTION_STARTED → EXPECTED_STATE → REVIEWED → CLOSED`.

- PREPARED kiểm tra đúng màn/control/counter, không chỉ package.
- CAPTURE_READY yêu cầu collector READY, service bound và recorder có frame giải mã được. Không chỉ file>1024byte.
- Đồng hồ case bắt đầu từ ACTION_STARTED; tự động thì harness tạo marker khi gửi gesture, human thì operator phát tín hiệu START. Chưa bắt đầu sau30giây thì PRECONDITION_NOT_MET, không product FAIL.
- Mỗi action chờ focus/state oracle với deadline riêng; xác nhận xong mới sang bước. Tổng cap vẫn180giây/journey, không tăng vô hạn.
- Thu event liên tục trong journey, snapshot trước/sau trạng thái quan trọng; đồng bộ device monotonic/host offsets, giữ first failure.
- Tách close/flush/disconnect trong finally độc lập, báo cleanup outcome cuối; kiểm tra loss/error/service drop fail-closed.

### Bước 3 — Hoàn thiện validator trước final run

Hai validator độc lập, không chỉ gộp boolean:

- **Acceptance:** decode video; parse XML/JSONL; đúng run/case/device/APK/source/window và thời gian; kiểm tra oracle cụ thể từng case. GPS fixture±0.001°, acquisition≤8giây; delayed system grant≥30giây; manual từ trống; Confirm mới tạo result; Hủy giữ draft; denied-forever USER_FIXED; error/live-region; network off/recovery; TalkBack sequence/state/action.
- **Provenance/cleanup:** artifact ổn định, hashes/bytes, actual installed APK, snapshot/restore, owned processes, AVD/protected/gate unchanged, no writer/alias; secret/PII scan.
- Reuse một video nhiều case chỉ được khi khai báo và kiểm chứng segment/marker riêng; không clone một event thành nhiều proof.
- Test đỏ/xanh phải bắt được hồ sơ giả vừa audit, sai control, sai run/time, video không decode, collector failure, callback writer failure, cleanup failure và missing case. Chuỗi reviewer PASS không được thay oracle máy đo.

### Bước 4 — Chạy một lượt final matrix

Sau khi input+runner+validator đạt mới khóa QA APK/source/harness fingerprint và chạy15case. GPS/permission9case có thể tự động bằng harness system UI; TalkBack6case chỉ chạy qua input đã được chứng minh ở bước1. Android builder/map phải thật, không chọn synthetic error button cho AER08.

Evidence r1/r2/r3 giữ làm lịch sử và supporting proof. Không sửa lại lifecycle chỉ vì collector lỗi. Nếu launcher/build input đổi, build QA cuối trước final matrix; không vừa chạy vừa đổi artifact. Nếu không đổi production, tái sử dụng regression cũ sau hash verification theo scope; không chạy backend lại để tạo số PASS không liên quan. Product defect mới phải có deviation allowlist trước sửa.

### Bước 5 — Đóng hồ sơ hoặc dừng có quyết định

Từ cùng manifest sinh report, addendum, ledger và checkpoint; không cập nhật tay nhiều trạng thái lệch nhau. Day103 addendum chỉ PASS khi15/15 oracle đạt và cả acceptance/provenance-cleanup đạt. Original gate giữ nguyên. Day104/105 chưa mở nếu còn BLOCKED hoặc residual risk chưa được chấp nhận.

## 5. Điều gì là “triệt để” ở đây

Triệt để không phải bảo đảm bằng lời rằng emulator sẽ hoạt động. Là loại bỏ vòng lặp: có một test cô lập nguyên nhân, driver/input contract khả thi, runner theo trạng thái, validator không thể nhận nhầm proof, và một exit decision bắt buộc trong ngân sách. Nếu còn giới hạn nền tảng thì chọn phương án thay thế rõ ràng, không kéo dài canary và không hạ chuẩn PASS.

## 6. Nguồn và giới hạn audit

- [Gate gốc](<D:/My Playground/PawMate/docs/management/gates/D103-EXIT-20260904.json>) và [addendum](<D:/My Playground/PawMate/docs/management/gates/D103-ANDROID-REVALIDATION-20260904.json>).
- [Stacktrace137](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260907-r2/collector137-diagnostic/logcat.txt:3161>).
- [Báo cáo r3](<D:/My Playground/PawMate/docs/qa/day103/DAY103_R3_HARNESS_PROGRESS.md>) và [harness validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260907-152224-r3/retained-harness-validation.json>).
- Android phân biệt manual, analysis, automated và user testing; hướng dẫn TalkBack yêu cầu đi qua focus và kích hoạt workflow, không chỉ service enabled: [Android accessibility testing](https://developer.android.com/guide/topics/ui/accessibility/testing).
- scrcpy SDK mouse inject ở Android API; UHID mô phỏng chuột, không tự đồng nghĩa touch/finger: [scrcpy4.1 mouse modes](https://github.com/Genymobile/scrcpy/blob/v4.1/doc/mouse.md).
- Không chạy emulator hoặc cử chỉ trong lượt audit09/09. Không xác định causal root của touch từ log capability hay lỗi TTS. Không claim mọi lỗi app đã hết.
