# Day122 — Android responsive và TalkBack: kết quả lượt r1

Ngày: 20/10/2026. Quyết định: **BLOCKED**, giữ Day123 `NOT_STARTED`.

## 1. Kết quả xác nhận

| Phạm vi | Kết quả | Giới hạn |
|---|---|---|
| Responsive Android | 104/113 dòng có assertion runtime | 0/113 dòng được nghiệm thu visual/native đầy đủ |
| TalkBack thật | 0/7 hành trình; cả bảy `NOT_RUN` | Không nâng semantics, cài package hoặc service setting thành proof focus/action |
| Local harness | 21/21 test PASS, exit0; syntax PASS | Validator và negative fixtures, không phải product acceptance |
| Flutter analyze cuối | Exit0, no issues | Không thay cho full regression/native matrix |
| Pet Edit, Shelter Chat | Hai lượt runtime-only độc lập exit0 với bàn phím Android thật | Không chụp lại visual; không phải thao tác TalkBack |
| APK production Day121 | Cài đúng hash, cold-launch `Status: ok`, có hierarchy màn onboarding | Smoke bị gián đoạn sau pull XML; chưa có bước Back, ảnh cuối và diagnostics đầy đủ |
| Source được bảo vệ | 852 file giữ fingerprint Day121 | QA instrumentation APK là artifact riêng, không đại diện APK production |
| Cleanup | Setting đã restore và đọc lại; owner process/serial không còn, config AVD giữ hash | Emulator đã vắng mặt khi tiếp tục; nguyên nhân kết thúc chưa xác định, không claim đã chủ động kill |

Nguồn máy đọc: `output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1/checkpoint-r2.json`, `acceptance-validation.json`, `local-harness-validation.json`, `restore-validation.json`, `cleanup-host-validation.json`.

**113 là denominator bắt buộc**, không giảm thành 105 để bỏ tám dòng Adoption bị fixture. Manifest giữ đủ 113 responsive và 7 TalkBack ID duy nhất. Những dòng có assertion nhưng thiếu ảnh/visual review vẫn là `INCONCLUSIVE`, không phải PASS.

## 2. Môi trường và provenance

- Android API35, AVD `PawMate_API_35`, serial do lane sở hữu `emulator-5556`; software renderer, read-only, không load/save snapshot. Không đổi toolchain.
- Native physical display/insets và logical test surface được ghi riêng. Các batch responsive dùng fixture backend/map/clock, **không chứng minh live GPS/API/network**.
- Source fingerprint Day121/122: `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.
- APK production bất biến: `day-121/closure-20261020-r2/production-debug.apk`, SHA256 `90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc`.
- QA APK được lưu riêng theo từng build/result. Riêng `runtime-390-first-failure-qa.apk` được bảo toàn sau lượt chạy, **không có build-receipt attestation tại thời điểm dispatch**; không dùng nó để đóng acceptance.
- Không sửa production Flutter, business logic, router, backend, API, feature flags, lockfile hoặc golden lịch sử. Không thao tác Supabase/browser/cloud. Không gọi model/image/API evaluation.

## 3. Assertion runtime và first failures

### Standard responsive

- `runtime-390`: exit1; 19 dòng có assertion runtime; hai Adoption fail vì fixture ảnh. Đây không phải cả batch PASS.
- `runtime-360-independent`, `runtime-430-independent`: mỗi batch exit0, 39 dòng assertion runtime. Tổng standard 97 dòng. Ảnh chụp có đen/`Test starting…`, nên không nhận visual.
- `runtime-390-fixture`: CLI exit0 nhưng setup fixture fail và **0 dòng thực thi**. Validator từ chối. Không tính `All tests passed` hoặc exit0 thành PASS khi thiếu oracle.
- Fixture host đã được đưa vào `cache/day122-host-fixtures`, trong khi Dart đọc `code_cache`. Lượt correction không xử lý đúng đích thực tế. Tám dòng P2-09/P2-10/DT-10 bị BLOCKED; nhánh fixture dừng sau correction.

### Stress và native IME

- Capture correction per-test sau render cho Home/Vet từng tạo ảnh hợp lệ; chỉ là canary ngoài denominator, không đủ đóng 113 dòng.
- Rescue expanded/selected: sửa thời điểm `ensureVisible`/settle trong test, assertion tương tác đã qua; không sửa production.
- Pet Edit: oracle cũ đo cả fixed CTA bar bao gồm spacer bàn phím nên báo sai. Đã đối chiếu ảnh và cấu trúc production; oracle mới đo `PawMateButton` thực. Lượt `petedit-runtime-only-oracle` exit0 chứng minh nút thao tác nằm trên IME, không phải sửa lỗi UI production.
- Lượt capture stress tiếp theo lại có ảnh stale/`Test starting…` và lỗi còn `SemanticsHandle` lúc teardown Onboarding. Giữ nguyên lỗi đầu tiên và các lượt correction; **không tính dòng Onboarding đã append thành clean PASS**.
- `stress-320-oracle-correction` exit1; chỉ giữ năm dòng có assertion độc lập rõ ràng: VetMap, Notifications, RescueExpanded, RescueSelected, MyRequests. Batch vẫn không PASS.
- Sau khi dừng capture, `petedit-runtime-only-oracle` và `chat-runtime-only` chạy riêng exit0 với native keyboard. Ghi rõ `NOT_RUN_CAPTURE_BRANCH_STOPPED`, không gọi đây là capture đã được sửa.
- Tổng runtime: 97 standard + 5 stress + Pet Edit + Shelter Chat =104. Chín dòng còn lại: tám fixture Adoption và Onboarding teardown chưa giải quyết.

## 4. Blocker còn mở

| ID | Phân loại | Bằng chứng / ảnh hưởng | Trạng thái |
|---|---|---|---|
| H-FIXTURE | TEST_DEFECT | Host asset không có ở Android `code_cache`, tám dòng chưa chứng minh | Correction exhausted; STOPPED |
| H-CAPTURE | TEST_DEFECT | Ảnh Flutter stale và teardown SemanticsHandle tái diễn sau correction | Correction exhausted; STOPPED |
| N-TALKBACK | NOT_RUN | Bảy hành trình thiếu bound-service + focus/action + reviewed video | BLOCKED cho acceptance |
| N-SYSTEM | NOT_RUN | Permission Controller grant/deny/recovery và system Back chưa đủ proof | BLOCKED cho acceptance |
| N-DIAGNOSTICS | INCOMPLETE | Lượt smoke/diagnostics cuối gián đoạn, không đủ full-window crash/ANR scan | Không claim zero fatal/ANR toàn lane |

Mobile MCP inventory không thấy thiết bị trong khi ADB có emulator của lane; đây là hai đường điều khiển khác nhau, không phải bằng chứng TalkBack sản phẩm hỏng. Không khởi động lại nghiên cứu driver Day103 từ đầu.

Chưa xác nhận product defect mới. XML uiautomator thiếu `content-desc` ở EditText **không đủ** kết luận thiếu accessible name: phải kiểm tra hint/semantics và focus thực. Những state fixture denied/offline cũng không phải system permission/network proof.

## 5. Verification và cleanup

- `node --test scripts/qa/day122/validate.test.mjs scripts/qa/day122/runtime-result.test.mjs`: 21/21 PASS, exit0; negative fixtures giữ fail-closed cho thiếu case/identity/outcome.
- `flutter analyze` tại mobile root: exit0, no issues; receipt `analyze-final.result.json`.
- Full regression 1.525 PASS + một skip backend logout và coverage 88,6443% là **baseline Day121**, không rerun và không claim fresh Day122. Không exclusion mới để né ca lỗi. Không thêm dependency; dependency/security audit mới chưa chạy trong lượt TEST-only này.
- Acceptance validator từ chối manifest thực tế còn thiếu proof, quyết định BLOCKED. Đây là hành vi đúng của validator, không phải chứng minh product fail hoặc PASS.
- Campaign journal có 120 case đã triage, integrity valid nhưng chỉ là `POST_RUN_TRIAGE_ONLY_NOT_PREACTION_DISPATCH_PROOF`. Không claim adoption full campaign vì các thao tác device trước đó không dispatch qua journal.
- Restore/readback: physical1080×2400, density420, font1.0, accessibility_enabled0, enabled_accessibility_services null, touch_exploration0, location_mode3 khớp snapshot ban đầu.
- Owner PID/start-time và QEMU đã vắng mặt; serial không còn; không P: mapping, không Flutter writer của lane. Giữ shared ADB. AVD config SHA256 trước/sau `edc2b5cdd4a51cdf0c64fb0836ddc61c3e24063df41acb02b53949f69a9d7844`; không claim full disk hash.
- Runtime đã biến mất trước kiểm tra host cuối, nguyên nhân chưa xác định. Không boot lại chỉ để làm đẹp cleanup. Không lưu snapshot mới; overlay read-only không được coi là đã đọc lại mọi file tạm.
- Raw evidence chỉ giữ local. Chưa có full secret/PII scan cho toàn bộ artifact lớn; **không upload/chia sẻ raw**, không claim toàn bộ evidence đã được kiểm duyệt privacy. Fixture tổng hợp, không chủ động gọi cloud/user data.
- Review mode: **SELF_CHECK**, không phải independent review.

## 6. Bước tiếp theo có giới hạn

Giữ cùng scope Day122, chưa mở Day123. Không chạy thêm cùng nhánh capture/fixture đã exhausted của r1. Lượt mới cần evidence root/version riêng và giải pháp khác có canary rõ:

1. Tách capture khỏi Flutter test lifecycle: dùng host-owned screenshot/screenrecord ở checkpoint, xác minh ảnh thực sự chứa đúng màn trước mở batch. Không coi conversion-return-success là ảnh hợp lệ; không tái sinh/ghi đè golden cũ.
2. Preflight fixture transport tới đường dẫn **quan sát được** trên đúng package/UID (`code_cache`), kiểm tra byte/hash/readability trước dispatch; không chạy zero-row suite.
3. Khóa APK/flow entry và phương thức input/collector hiện có cho bảy TalkBack journeys; oracle focus-event + action + video, không semantics-only hoặc một journey nhân thành bảy.
4. Chạy system permission/Back còn thiếu bằng hệ thống Android thật, rồi thu diagnostics theo process/time của từng ca.
5. Chỉ sau đủ 113 visual/native + 7 TalkBack và cleanup/provenance mới đóng gate PASS. Bất kỳ lỗi sản phẩm thật nào phải ghi Day124 FIX/RETEST/deviation trước sửa production.

Không đề nghị giảm tiêu chí, bỏ case, thay gate lịch sử hoặc mở Day123 khi còn blocker.
