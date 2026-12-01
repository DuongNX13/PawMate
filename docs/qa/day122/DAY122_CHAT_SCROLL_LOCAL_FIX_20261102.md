# Day122 — Đóng nguyên nhân finder sau Send, phạm vi local QA

Kết quả: **PASS_LOCAL_REGRESSION_ONLY**. Day122 vẫn **BLOCKED**, Day123 **NOT_STARTED**. Không boot emulator, build APK hoặc gọi API/model trong phần sửa local này.

## Nguyên nhân được chứng minh

Reproduction giữ nguyên recipe trước sửa, viewport 360×800 và 430×932, inset bàn phím 303 logical. Trên 360×800, lỗi trùng R20 tại `day122_closure_journeys.dart:269`: finder không thấy text sau Send. Diagnostic cùng thời điểm ghi `source.sent=[Đặt lịch hẹn]`, provider có `qa-sent-1:Đặt lịch hẹn`, draft rỗng. Trên 430×932 bubble đã được dựng nhưng không hit-testable. Đây là **TEST_DEFECT của recipe tìm nội dung trước khi cuộn**, không phải bằng chứng gửi tin thất bại.

`_MessageList` nằm sau context header trong ListView lazy. Bản sửa QA chỉ định đúng `adoption-chat-message-list`, lấy Scrollable duy nhất thuộc list, cuộn có giới hạn tối đa 8 bước để giải quyết lazy extent, rồi vẫn đòi đúng một bubble visible/hit-testable. Hai thao tác Send đều giữ kiểm tra source effect, bubble và draft-clear. Không bỏ assertion để lấy xanh; không sửa production.

## RED/GREEN và first failures

Evidence root: `output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261102-chat-scroll`.

| Bằng chứng | Kết quả |
|---|---|
| `red.json` | First wrapper failure: quoting nhiều từ làm Flutter coi argument thành path không hợp lệ; không tính là regression RED. Sửa selector thành một argument `--plain-name=scroll`. |
| `red-repro.json` | First test-setup failure: đọc MediaQuery dưới Scaffold thấy inset 0 vì Scaffold đã consume inset. Không tính là native-bug reproduction. Sửa điểm kiểm tra lên trên Scaffold; vẫn kiểm tra view inset 303. |
| `red-ime-ready.json` | **2 FAIL**, dùng helper trước sửa và test IME đã sẵn sàng; cùng symptom text không dựng/không visible, state đã có message. Đây là RED hợp lệ. |
| `green.json` | **2 PASS** sau QA scroll correction ban đầu. |
| `focused.json` | **47 PASS / 3 FAIL**: khi không có IME, chip quick reply và bubble trùng text khiến global locator mơ hồ. Giữ first failure; một correction riêng cho locator ownership. |
| `green-final.json` | **2 PASS**, cùng regression test với RED hợp lệ, dùng helper cuối. |
| `focused-final.json` | **50 PASS**, gồm recipe, journey, stage và capture-sync; không skip mới. |
| `analyze.json` | Exit 0, không issues cho hai file Dart thay đổi. |
| `validation.json` / `manifest.json` | Seal local đã kiểm tra source852 nguyên trạng, cùng test RED/GREEN, hash inputs cuối và writer stability. |

## R20 terminal publication riêng

`publication-20261102-r20-terminal` là **read-only publication của partial failure đã dừng**, không gia hạn native envelope. Kiểm tra lại 92 raw artifacts, 4 PNG/checkpoint/ACK, APK, historical pins, source852, gate và AVD. Raw R20 không thay đổi. Settings restore/readback và cleanup receipts giữ nguyên; serial/ports được đọc lại không còn. Manifest SHA256 `0d4d8af7d59c710fd40ddb9682677bb45c3fd66d0c40172d4c8376fc866ca996`.

Original closer exit 1 do deadline vẫn được giữ; không tạo manifest giả trong raw R20. Diagnostics có `UNRESOLVED_MATCHES` do exception của test; không claim zero fatal/full-Day diagnostics. Secondary `run-as unknown package` chưa được chứng minh nguyên nhân, không âm thầm đóng bằng suy đoán uninstall.

## Giới hạn và bước còn lại

- Đây là widget test với inset tổng hợp, không chứng minh native IME typing hoặc TalkBack.
- QA journey input đã đổi: APK R20 không đại diện helper mới. Device retest **NOT_RUN**; cần build QA mới nếu mở native successor. Không tái chạy R20 hoặc sửa deadline cũ.
- Local regression đã đi đủ 7 stage và gửi đúng 2 tin ở hai viewport. Không cộng chúng thành 7 genuine TalkBack PASS hoặc full responsive acceptance.
- Không sửa Flutter production, backend, API, router, feature flags, lockfile, SRS, Supabase hoặc gate gốc. Không độc lập-review claim.
- Còn: chạy lại Chat bằng artifact mới trong envelope native hợp lệ, xử lý secondary terminal polling nếu tái hiện, và hoàn tất các gap toàn Day theo contract 113 responsive + 7 genuine TalkBack; 5 system supplemental riêng.
