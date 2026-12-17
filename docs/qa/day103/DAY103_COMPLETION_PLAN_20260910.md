# Day 103 — Kế hoạch đóng Android Revalidation, ngày 10/09/2026

Trạng thái tài liệu: **PROPOSED — chưa thực thi lượt device mới hoặc sửa production**.

## 1. Quyết định cần đạt

Giữ nguyên gate Day103 gốc đã PASS. Đưa **addendum Android Revalidation** từ BLOCKED sang PASS bằng đủ 15 case/subcase trên artifact cuối, không dùng canary hoặc widget test thay bằng chứng Android. Không mở Day104/105 trong kế hoạch này.

Kế hoạch giữ nguyên tiêu chí nghiệm thu trước đây; thay thứ tự thực thi và khắc phục các thiếu sót mới tìm thấy. Không cam kết PASS bằng thời gian hoặc bằng cách bỏ điều kiện chưa đạt.

### Baseline đã kiểm tra lại

- Checkpoint mới nhất: `Knowledge log/knowledge_15-10_09-09-2026.md`.
- Run tham chiếu: `closure-20260909-1426-r3`; recorder có live readiness sạch, native/Flutter OFF/ON đạt machine oracles; có video/counter/focus/Back. Chưa đồng nghĩa sáu product journeys PASS.
- `tranche-cleanup.json` của run trên PASS; ADB hiện không có emulator kết nối. Không có lượt device đang mở.
- Service GPS, picker, lockfile và gate gốc hiện vẫn khớp hash đã ghi. Gate gốc SHA256 `90E2CFECDB393BACD4B4DBC88DD36B8206500A0F3A32359699DD42C8C8EC4ED0`.
- 28 focused / 838 full PASS + 1 skip là evidence lịch sử của bản lifecycle, không phải lượt test mới ngày 10/09. Recorder/validator 16 PASS cũng không phải acceptance toàn lane.

## 2. Blocker thực tế và nguyên nhân kéo dài

| ID | Bằng chứng hiện tại | Kết luận / việc phải đóng |
| --- | --- | --- |
| B1 | XML: EditText cha có hint Kinh độ; EditText con clickable, focusable, accessibility-focused nhưng text/content-desc/hint trống | Focus không đi thẳng đến địa chỉ vì đang vào node con. Nghi vấn semantics sản phẩm, không phải chỉ selector sai. Cần xác minh label association và semantics tree trước fix |
| B2 | `PawMateTextField` bọc TextFormField bằng `Semantics(textField: true, label: ...)`; test hiện kiểm tra node ngoài, chưa loại trừ editable con không nhãn | Có giả thuyết nguyên nhân rõ nhưng chưa đủ counterfactual để kết luận fix. Component được gọi ở 7 màn, phạm vi ảnh hưởng lớn hơn picker |
| B3 | Gesture runner dùng nhãn cố định, tọa độ cố định; 60 giây action, observe80/record90; snapshot giữa action khi OFF | Runner đang là canary, chưa phải runner acceptance. OFF chỉ là không observe liên tục, không phải cả journey không có collector |
| B4 | Validator chỉ cho `human_native_emulator`; trường source/APK chỉ được kiểm tra hình thức; focus chỉ cần một event package đúng | Không khớp input-v2 đã duyệt; thiếu liên kết action→focus→result, run/case/time/build và oracle cụ thể |
| B5 | Gate có `reason` lịch sử nói recorder còn hỏng nhưng `latest_capture_status` đã phủ định; ledger cũng chưa phản ánh đầy đủ run14:26 | Hồ sơ trạng thái không đồng bộ khiến lượt sau dễ làm lại phần đã xong |
| B6 | Final15 chưa đầy đủ; bằng chứng GPS/permission cũ nằm nhiều run; video raw H264 có thời gian remux nominal | Phải khóa artifact cuối, chạy/review matrix nhất quán; không đo 8giây/30giây bằng duration video remux |

Recorder và driver không còn là giả thuyết cần thiết kế lại. Không nâng RAM, đổi framework, đổi toolchain hoặc sửa GPS lần nữa khi chưa có product failure mới.

## 3. Phạm vi, quyền và rollback

Được đưa vào kế hoạch: harness, collector, validator, QA-only launcher/fixture khi thực sự thiếu khả năng quan sát, tests, report, addendum, ledger và checkpoint.

**Production deviation mới chỉ kích hoạt sau xác nhận B1/B2 và phê duyệt phạm vi:** `Day103-textfield-accessibility`. File dự kiến `mobile/lib/core/widgets/pawmate_text_field.dart`; caller picker chỉ sửa nếu chứng minh shared fix chưa đủ. Đây không nằm trong allowlist collector-only cũ. Không sửa component trước khi ghi deviation và có thẩm quyền tương ứng.

Giữ nguyên business logic, API/backend, data model, navigation/router, flags false/false, thiết kế visual, lockfile và gate Day103 gốc. Không blanket-rebaseline A0/protected files. Hash delta chỉ dành đúng file được duyệt.

Trước mỗi delta: lưu HEAD + scoped dirty-content inventory, bản sao exact file, source/build inputs, APK/collector/driver hashes, AVD gốc. Rollback khôi phục đúng delta của lane từ bản sao, không reset worktree hoặc ghi đè thay đổi khác.

## 4. Lộ trình thực thi

### W0 — Khóa contract và bảng bằng chứng còn thiếu (15–20 phút)

1. Tạo một run root mới, không ghi vào manifest đã đóng.
2. Lập `acceptance-contract.json`: đúng 15 ID, precondition, action, post-state, oracle, evidence types và required build role cho từng case.
3. Lập `evidence-reuse.json`: cái gì chỉ là supporting/counterfactual, cái gì có thể tái dùng sau hash verification, cái gì bắt buộc chạy final. Không nâng supporting proof thành PASS.
4. Khóa driver/recorder hiện tại. Audit video và event của 4 canary đã có; không rerun toàn bộ để tạo thêm số xanh.
5. Chuẩn bị một nguồn trạng thái hiện hành; report/gate/ledger sẽ sinh hoặc đối chiếu từ đó. Chưa đổi quyết định gate trong bước lập contract.

**Exit:** 15 ID duy nhất, mỗi ID có oracle thật; danh sách missing proof và allowlist rõ; quyền/rollback sẵn sàng.

### W1 — Xử lý dứt điểm node EditText không nhãn (30–60 phút local, device proof giới hạn riêng)

**Chẩn đoán:** đọc raw parent/child XML + focus events tại Kinh độ, đối chiếu tree Flutter với UI Android. Thu thêm hint, label association (`getLabeledBy` tương thích API35), editable, text-selection/actions và định danh node/parent nếu observation hiện tại thiếu. Không suy ra “không có nhãn” chỉ vì content-desc trống; không tự coi nhãn cha là nhãn của child.

**Test đỏ trước sửa:** fixture dùng đúng `PawMateTextField` cho latitude/longitude/address, font1/2, empty/filled/error, enabled/disabled/read-only, multiline và keyboard. Assert trên semantic node thực sự có khả năng edit/setText/focus, không chỉ wrapper có label. Kiểm tra control quan trọng không tạo thêm focus stop thiếu accessible name. Nếu widget layer không tái hiện Android split, giữ kết quả UNPROVEN và dùng fixture Android trước/sau, không bẻ assertion để tạo RED.

**Nhánh quyết định:**

- Nếu label association hợp lệ và không tạo thao tác mơ hồ: phân loại TEST_DEFECT; cập nhật resolver đọc đúng liên kết, vẫn giữ proof focus/action thực tế.
- Nếu editable child thực sự thiếu nhãn/duplicate focus: xác nhận PRODUCT_DEFECT, kích hoạt deviation đã duyệt. Gắn semantics vào editable field đúng chỗ, bảo toàn native editing/selection/cursor, required/error/disabled/read-only, password masking, maxLength/counter và keyboard. Không ExcludeSemantics toàn input để che lỗi; không chọn MergeSemantics một cách mặc định.

**Regression:** 7 caller screens: onboarding, login, register, rescue create, rescue info, rescue location picker, adoption request. Ưu tiên component + các test caller sẵn có; không redesign 7 màn.

**Exit:** có root-cause verdict và red/green hợp lệ cho fix, không còn node edit quan trọng không tên; visual/form behavior không đổi. Nếu đây là lỗi ngoài phạm vi đã duyệt hoặc platform defect chưa có fix an toàn, dừng với deviation cụ thể, không lặp driver.

### W2 — Runner acceptance theo trạng thái, không theo kịch bản đoán trước (45–75 phút local)

Refactor các helper hiện có, không thay framework:

1. Một runner cho setup → await-state → focus → action → oracle → capture → cleanup. Case có cấu hình riêng cho serial, APK role, package/window mong đợi, thời hạn và precondition.
2. Locator: package/window + role + text/content-desc/hint/label association hợp lệ; phải đúng một control. Tọa độ chỉ được tính từ bounds của checkpoint mới, kiểm tra viewport và IME; tuyệt đối không sửa tọa độ để bỏ qua failure.
3. Sau mỗi action cần checkpoint mới hơn action. XML duplicate do root xuất hiện cả ở `hierarchy/node` và `windows` không được đếm hai lần; chỉ root/window đang thao tác. Unknown actionable node phải được phân loại, không skip mù.
4. Collector độc quyền bằng lock/owner trên serial. Một kết nối/journey, không snapshot collector thứ hai khi observe còn chạy; chờ FINISHED + process exit + file flush. Snapshot atomic để tránh đọc XML đang ghi.
5. Khóa precondition focus và reset state trước case. Field test từ trống; không dùng RESULT/toạ độ của case trước. AER05 giữ lịch sử hai lần deny trong cùng case; AER06→07 là chuỗi phụ thuộc khai báo, không pm clear giữa hai case.
6. Permission và IME là window riêng, không tap control phía dưới modal. Dialog grant/deny dùng đúng resource ID quan sát được; không đổi selector “deny forever” im lặng.
7. Tách data entry khỏi action proof: AER không-TalkBack có thể dùng nhập text qua ADB với nhãn nguồn rõ; TB05 phải mở field, nhập fixture bằng IME thật qua native gesture đã kiểm chứng, đọc lại giá trị và Confirm bằng TalkBack. Không `ACTION_SET_TEXT`, callback, adb input text hoặc test hook thay proof nhập bằng TalkBack. Nếu cần kiểm thử key input primitive, dùng fixture QA riêng trước product case; không tuyên bố canary button đã chứng minh IME.
8. Input vẫn `automated_native_gesture`, không đổi thành human trong manifest. ADB tap/swipe/ACTION_CLICK không được đi vào TB acceptance path.
9. Journey hành động tối đa 180 giây; collector/recording window phải bao toàn bộ action từ READY đến oracle cuối, không dùng cấu hình80/90 cũ cho journey180. Nếu setup tiêu hao budget capture, không dispatch action rồi cắt mất cuối; ghi NOT_RUN. Watchdog là ceiling, không phải lý do chờ cố định cho mỗi step.
10. Video theo frame sequence + timestamp sidecar (run/case, capture interval, device uptime, action/focus/result). GPS/deadline dùng monotonic trace; không dùng FPS nominal để đo thời gian.

**Tests local bắt buộc:** hint-only field, parent-label/child-editable, duplicate nodes, wrong modal/package, stale checkpoint, IME obstruction, collector overlap, process hang, output truncated, service drop, recorder not ready, failed final worker và deadline. Mutant/counterfactual phải bị bắt.

**Exit:** runner đủ primitive cho toàn matrix, phân loại failure rõ, không trial-and-error trên emulator để viết tiếp harness.

### W3 — Validator không thể nhận nhầm bằng chứng (30–45 phút local)

Hai validator tách biệt, không đổi fail thành pass bằng field `reviewer`:

**Acceptance:**

- Đúng 15 case duy nhất và build-role: AER01 bắt buộc APK bất biến; AER02..08 + TB01..06 dùng cùng QA artifact cuối; production debug smoke là artifact riêng ngoài denominator.
- `automated_native_gesture` chỉ được chấp nhận cùng driver fingerprint, canary evidence đã review và action trace native; vẫn hỗ trợ human-native nếu có proof tương ứng. Không chỉ thêm enum rồi bỏ kiểm tra.
- Đối chiếu run/case/serial/API/APK/source/collector/command/interval từ raw artifacts, không chỉ string có độ dài SHA64.
- TB từng action: expected control → accessibility focus event cùng node/window → gesture → observable outcome; đủ service/touch exploration trước/sau; chú ý UI keyboard đổi window. Không dùng một event focus bất kỳ cho cả journey.
- Video decode + frame review, XML parse, JSONL parse, checkpoint trước/trong/sau. Kiểm tra bounds/touch targets ở đúng state; control offscreen nhưng scroll-reachable không bị kết luận clipping chỉ bằng snapshot đầu.
- Oracle GPS/permission/manual/network/Confirm/Cancel phải có assertion riêng; status PASS và file hash đúng chưa đủ.
- Negative fixtures: artifact sai run/case/build, video không chứa action, focus control khác, thiếu hint/association, thiếu selected/disabled state, stale result, AER03b dưới30giây, đo GPS từ trước permission, manual có dữ liệu cũ, thiếu UID-network proof, collector lỗi, thiếu case. Tất cả phải FAIL; bộ fixture hợp lệ PASS.

**Provenance/cleanup:** installed APK hash, protected hashes, process ownership, settings/network/permission restore, AVD gốc, no writer/alias, file stability/bytes/hash, secret/PII scan. Đánh giá riêng với acceptance.

**Exit:** red/green cho validator và harness đạt trước final matrix; không chỉnh validator giữa run để hợp thức hóa evidence.

### W4 — Khóa artifact cuối và smoke ngắn (không lặp canary vô hạn)

1. Nếu không thay Flutter/build inputs, kiểm tra fingerprint và tái dùng QA APK đã khóa. Nếu shared semantics/QA launcher đổi, analyze/tests/build lại trước matrix; QA không fake GPS/map hoặc bật warm-up.
2. Các lệnh regression khi có production delta: analyze → test component/shared callers → focused Day103 → rescue suite → full test --coverage → build QA/debug production. Retain exact commands/exits/skip. Existing conditional backend/logout skip ghi đúng tên/lý do, không tính PASS; không phát sinh skip mới.
3. Khởi động clone API35 ở5556 chỉ khi serial trống; snapshot settings sau3 mẫu TalkBack bound/touch1 nhất quán. Không đụng AVD gốc hoặc emulator khác.
4. Smoke collector/recorder/input tối đa10phút. Nếu collector thay đổi: OFF thật không có collector trong toàn action sequence, dùng video/counter; ON có focus event. Chạy paired native/Flutter ngắn chỉ để xác minh delta, không tái làm nghiên cứu driver. Làm rõ evidence OFF lịch sử chỉ có snapshot xen kẽ.
5. Kiểm chứng ô text/IME trên QA fixture khi cần, rồi bỏ fixture khỏi acceptance data. Nếu preflight thất bại sau một correction, không dispatch matrix.

**Exit:** manifest fingerprint cuối, installed QA hash đúng, root/service/capture/input sẵn sàng; không tiếp tục code giữa final run.

### W5 — Final matrix 15 case/subcase

Mỗi row có precondition, fixture, command, expected/actual, timestamps host+device, build role, reviewer, screenshots/XML/video/log liên quan. Không clone proof từ row khác; AER06→07 dùng chuỗi khai báo và segment riêng.

| Case | Setup và oracle phải đạt |
| --- | --- |
| AER-01 | APK bất biến hash `e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad`, pull installed hash khớp, cold-launch ổn định, không fatal/ANR |
| AER-02 | QA cuối, permission granted, cold GPS; inject longitude106.7009 latitude10.7769; sai số mỗi trục ≤0.001°, acquisition≤8s; chưa Confirm thì RESULT/draft chưa commit |
| AER-03a | Permission chưa cấp; đúng Android Permission Controller; grant nhanh → GPS≤8s tính từ acquisition → Confirm đúng fixture, không bấm GPS lần hai |
| AER-03b | Giữ system dialog≥30s, grant → GPS≤8s từ acquisition; không timeout thời gian người dùng đọc, không retry |
| AER-04 | Clean deny → permission error/live-region → hai ô từ trống → nhập fixture → Apply → Confirm đúng |
| AER-05 | Hai deny trong cùng case; package permission flags USER_FIXED đúng; không dialog loop; manual từ trống thành công |
| AER-06 | Permission đã grant, location OFF; lỗi service-disabled, manual từ trống thành công; lưu state cho AER07 |
| AER-07 | Bật location, relaunch không clear/reinstall; permission giữ nguyên, GPS phục hồi≤8s |
| AER-08 | Emulator offline thật trước map lạnh; production map builder; connectivity + lỗi request liên kết đúng UID/time + fallback; Retry/manual hoạt động; mạng ON → map recovery≤30s. Không synthetic map-error, không đổi host firewall |
| AER-TB-01 | Font2, mở picker thật; xem đầu/cuối và scroll, không clipping/overlap/CTA bị che; lưu logical viewport và insets thật |
| AER-TB-02 | Focus heading/privacy/GPS/manual fields/Apply/status/Confirm/Hủy; mọi control reachable, không focus trap hoặc editable không nhãn |
| AER-TB-03 | Chưa chọn vị trí: Confirm disabled đúng tree và không kích hoạt; nhãn/role/state của actionable controls hợp lệ |
| AER-TB-04 | Deny thật: error/live-region có tree+event, manual fallback reachable, không bị modal/IME che |
| AER-TB-05 | Từ trống, focus/edit qua IME thật, nhập fixture → Apply → selected → Confirm enabled, double-tap Confirm → kết quả đúng; có focus/action/video tương ứng |
| AER-TB-06 | Chọn tạm rồi Hủy bằng TalkBack → draft/result không đổi; focus trở về đúng control mở picker |

Thứ tự ưu tiên: AER01 → QA install → TB03/B1 confirmation → TB05 (nguy cơ cao nhất) → các TB còn lại → AER02..08. Reset riêng mỗi case trừ AER06→07; lưu TB evidence riêng với font2. Không claim exact320×568 nếu thiết bị hiện chỉ được đặt font2; báo kích thước logical thật và dùng stress test đã định nghĩa khi cần.

Nếu source/QA APK đổi sau product correction, mọi final QA case của build cũ mất tư cách acceptance cho build mới và phải chạy lại. Evidence cũ giữ làm reproduction. Nếu chỉ harness đổi, lập impact map và rerun các case dùng đường capture/oracle bị ảnh hưởng; không tùy ý trộn.

### W6 — Chốt regression, diagnostics, cleanup và hồ sơ (20–30 phút)

1. Cài production debug cuối, pull hash và cold-launch smoke flags false/false. Không dùng QA launcher làm proof production UI.
2. Scan fatal/ANR/Flutter/platform-channel theo PID/UID, case interval và device clock; collector failure không bị bỏ qua chỉ vì khác package. Giữ lỗi lịch sử ngoài final run, không xóa log để claim zero failures.
3. Restore permissions, location, connectivity, font, accessibility/touch từ baseline; dừng đúng process/serial của run, gỡ fixture và collector riêng. Không kill ADB server/unrelated process. Nếu restore cần stateful clone, giữ metadata kiểm chứng trước khi đóng.
4. Dừng writers, xác minh size/mtime ổn định, hash/byte count toàn artifact; secret/PII scan và bản redact chia sẻ. Không upload raw evidence.
5. Acceptance validator và provenance/cleanup validator đều PASS. Report đọc được và machine result phải thống nhất.
6. Cập nhật addendum, report, ledger và knowledge checkpoint từ cùng acceptance manifest; chuyển `reason` cũ thành lịch sử có nhãn thay vì để hai current statuses mâu thuẫn. Original gate không sửa. Chưa tự bắt đầu Day104.

**Exit cuối:** 15/15 PASS, không product defect/harness blocker trong scope, regression cần thiết PASS, cleanup/provenance PASS. Nếu chỉ external live map recovery chưa chứng minh: có thể đề xuất residual risk theo contract cũ, nhưng không tự coi đủ để mở Day104.

## 5. Ngân sách và điểm dừng đề xuất

- Local preparation W0–W3: dự kiến2–3giờ; nếu W1 cần shared fix/build thì có thể dài hơn. Đây là ước lượng, không phải bằng chứng sẽ PASS.
- **Một completion envelope device mới tối đa120phút**, chỉ mở sau W0–W3 đạt và người dùng phê duyệt thực thi kế hoạch. Không cộng thêm các lượt30/45phút im lặng. Mốc dự kiến:10phút preflight,35phút TB,35phút Android,20phút kiểm tra affected case,20phút smoke/cleanup. Mọi correction tính trong cùng envelope.
- Mỗi failure class harness/environment tối đa1 correction dựa trên evidence; cùng lỗi lặp lại sau correction phải dừng nhánh và ghi blocker. Product failure không retry để lấy xanh; correction production theo deviation rồi rerun impacted tests.
- Đến mốc100phút không bắt đầu journey mới, dành phần còn lại cho cleanup. Hết120phút đóng run và báo chính xác case còn thiếu; không đổi deadline trong budget file.
- Không model/image/API evaluation, không tải dependency/driver/framework mới. Không cần human hybrid mặc định vì input-v2 đã được duyệt; chỉ đề xuất hybrid/real-device nếu native path gặp giới hạn đã chứng minh, cần lựa chọn riêng.

## 6. Deliverables và Definition of Done

- `acceptance-contract.json`, `evidence-reuse.json`, final source/build fingerprint và per-case evidence.
- Bug/deviation report B1 nếu xác nhận, regression RED/GREEN và impact review shared component.
- Harness/validator tests và counterfactual; artifact type + behavioral correlation checks.
- Final manifest15cases, acceptance-validation.json, provenance-cleanup-validation.json, diagnostics/PII scan.
- Report, addendum, ledger, checkpoint đồng nhất; không còn current reason cũ.
- PASS chỉ khi các điều kiện trên đồng thời đạt. Case chưa chạy, REVIEW_REQUIRED, INCONCLUSIVE hoặc test skip không được tính PASS.

## 7. Nguồn đã đối chiếu và giới hạn

Local source: `mobile/lib/core/widgets/pawmate_text_field.dart`, `rescue_location_picker_sheet.dart`, shared primitive tests, `scripts/qa/day103/Invoke-Day103GestureCanary.ps1`, `Invoke-Day103Collector.ps1`, `Day103AccessibilityDump.java`, `acceptance.mjs`, `record-android-stream.mjs`, run14:26 raw XML và cleanup.

Nguồn chính thức: [Flutter Semantics.textField](https://api.flutter.dev/flutter/semantics/SemanticsProperties/textField.html), [Flutter MergeSemantics](https://api.flutter.dev/flutter/widgets/MergeSemantics-class.html), [Android AccessibilityNodeInfo](https://developer.android.com/reference/android/view/accessibility/AccessibilityNodeInfo). Chúng giải thích role/merge/hint/label association; không chứng minh bản sửa cụ thể sẽ đúng. Kiểm tra theo SDK local/API35, không dùng API mới hơn bằng suy đoán.

Lượt ngày10/09 hiện chỉ audit và lập plan; chưa sửa code, chưa chạy emulator hoặc đổi gate. Local task ledger toàn máy không có entry Day103 cập nhật; repo ledger + evidence là nguồn cho roadmap này. Global context-budget snapshot cũ không được dùng làm tỷ lệ context hiện tại.
