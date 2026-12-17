# Day122 — Onboarding native capture và visual successor r3

Kết luận: **PARTIAL; Day122 vẫn BLOCKED; Day123 NOT_STARTED**. Đã đóng khoảng trống runtime Onboarding cuối cùng, đưa tổng responsive runtime lên **113/113**. Điều này chưa tương đương nghiệm thu toàn bộ hình ảnh, TalkBack hoặc permission hệ thống.

## Kết quả đã xác nhận

| Hạng mục | Kết quả và giới hạn |
|---|---|
| Responsive runtime | 113/113: 112 kết quả r2 được kiểm tra nguyên vẹn và một Onboarding stress chạy mới |
| Native Onboarding stress | API35, 320×568, font2.0; hai checkpoint đúng màn Onboarding; IME Android thật; CTA hit-testable nằm trên IME; drive exit0 |
| Visual acceptance | 16 PASS, 1 FAIL, 96 pending trên 113 dòng. PASS chỉ cho bố cục fixture ở những checkpoint đã xem, không thay proof hành vi/live API |
| Năm màn chính | 15/15 dòng Home/Vet/Health/Rescue/Profile tại360/390/430 đã xem hai ảnh gốc mỗi dòng; bottom nav cố định ở đáy, icon Rescue shield giữ nguyên |
| Detail bổ sung | Adoption Detail P2-10 tại360 đạt kiểm tra hình ảnh top/end |
| Stress | Tám dòng vẫn pending visual đầy đủ: thiếu ảnh giữa form/list hoặc cuối vùng cuộn con; không gọi sự thiếu ảnh là product defect |
| TalkBack thật | 0/7 hành trình nghiệm thu; lượt r3 không chạy hoặc claim TalkBack |
| Permission Controller | Grant/deny/recovery hệ thống vẫn chưa thực hiện trong Day122 |
| Local harness | Identity guard RED exit1/GREEN exit0; 21 Node tests PASS; 3 ownership-time assertions PASS; ownership counterfactual RED1/GREEN0 |
| Coverage | 100% line/branch/function của riêng checkpoint.mjs; không phải coverage toàn app |
| Analyze | Hai file QA mới được analyze riêng, exit0; không trình bày thành full production analyze mới |
| Diagnostics | Không thấy fatal/ANR/Flutter/platform exception trong logcat thu liên tục của ca Onboarding mới; không claim zero-fatal cho các journey chưa chạy |
| Provenance | 852 file nguồn và fingerprint giữ nguyên; 2.145 publication pins r1/r2 được xác minh; gate cũ không đổi |
| Cleanup | Restore settings/display rồi đọc lại; owned PID/serial5556/ports5556–5557 không còn; AVD config không đổi; shared ADB giữ nguyên |

## Nguyên nhân và thay đổi QA

1. Hồ sơ r1 có timeout Onboarding trước khi xuất hiện SemanticsHandle teardown assertion; lỗi test sau đó là Pet Edit và ảnh mang tên Onboarding cũ thực tế hiển thị Pet Edit. Vì vậy chưa đủ căn cứ gọi đây là leak semantics của production. First failures lịch sử được giữ nguyên.
2. Test mới chỉ chạy một màn, checkpoint có run/case/stage riêng. Dart chờ ACK, host chụp compositor Android và kiểm tra identity, kích thước, CTA/IME trước khi tiếp tục. Không dùng đường takeScreenshot nội bộ cũ để quyết định PASS.
3. Test kết thúc, unmount và drive trả exit0; có hai ảnh đúng Onboarding. Thời điểm CTA mới được đo ở51..121dp, IME bắt đầu285dp, native bottom inset283dp. Những số này chỉ thuộc viewport320×568/font2 của ca mới.
4. Không sửa production. Nguyên nhân nội bộ của future screenshot cũ chưa được chứng minh triệt để; r3 chứng minh transport đơn ca mới hoạt động và không tiếp tục nhận ảnh của test kế tiếp.

## Lỗi sản phẩm đã xác nhận, chưa sửa

**D122-VIS-001 — P1-03 Register: Back touch target chồng status bar**, mức P2 provisional.

- Ảnh native360 cho thấy phần trên nút Back nằm trong vùng status bar.
- Source Register dùng SafeArea(top:false) và Positioned(top:16). Probe local với MediaQuery top32 đo Back top16: assertion mong top≥32 thất bại, exit1.
- Đây là diagnostic FAIL có chủ đích, không phải test sửa lỗi RED/GREEN. Không có claim fixed.
- Ghi riêng defect ledger, chuyển Day124 FIX/RETEST theo entry contract; chưa mở Day124. P2 provisional không được dùng để tự thay đổi thứ tự roadmap hoặc tiêu chí gate. Những thiếu sót visual/TalkBack/permission hiện đủ giữ Day122 BLOCKED độc lập với finding này.

## Visual còn thiếu — không chạy lại toàn matrix để lấy ảnh giống nhau

- Onboarding/Pet Edit: ảnh giữa các ô nhập.
- Vet stress: cuộn đúng panel permission bên trong, xác minh toàn bộ CTA. Source panel có SingleChildScrollView riêng; harness cũ chọn vùng cuộn đầu tiên nên ảnh cuối chưa chứng minh panel-end.
- Notifications: phần giữa quiet-hours card và full accessible heading.
- Rescue expanded: CTA Thu gọn, thẻ cuối và phần giữa danh sách.
- Rescue selected: toàn bộ selected card, nút đóng và Xem chi tiết trong vùng an toàn phía trên nav.
- Shelter Chat: message/status giữa trang, cuối hàng quick reply và composer có nội dung/action thật.
- My Requests: các thẻ giữa danh sách12 phần tử, không chỉ thẻ đầu/cuối.
- Các dòng khác: tiếp tục từ manifest successor, dùng ảnh gốc đã pin; không tự động suy ra PASS do runtime xanh hoặc guard ảnh không đen.

## First failure, correction và giới hạn

- Restore đầu tiên dừng vì so sánh start-time: JSON tự parse DateTime, ép string làm lệch định dạng locale dù cùng timestamp. Đã giữ lỗi; một correction dùng UTC ticks và kiểm tra executable/command/serial. Counterfactual lỗi cũ đỏ, bản so sánh mới xanh; restore/readback và process termination sau đó PASS.
- Thu stages.jsonl sau drive gặp package không còn do Flutter test lifecycle/uninstall; giữ stages-unavailable.json. Không xóa lỗi hoặc chạy lại để che. Hai checkpoint/response, command exit và APK binding vẫn có artifact riêng.
- LSP TypeScript/Biome trên host thiếu. File patch được kiểm tra tồn tại; dùng Node syntax/runtime và Dart analyze trực tiếp, không cài dependency toàn cục.
- Không phát sinh production/dependency change: full regression, coverage toàn app và dependency audit Day121 là inherited evidence, không trình bày thành lượt mới. Không gọi API/model/imagegen; không mở browser/Supabase.
- Review mode SELF_CHECK, không independent review. Dữ liệu fixture; media giữ local. Scan credential có scope, không chứng nhận toàn bộ224 ảnh cũ sạch PII và không upload raw.

## Artifact và lệnh

Root: output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3.

- `node scripts/qa/day122-r3/run.mjs init|local|run|verify`: các bước đã thực thi riêng, exit0.
- `node scripts/qa/day122-r3/quality.mjs`: exit0; RED/GREEN, coverage guard, analyze probe và diagnostics.
- `node scripts/qa/day122-r3/close.mjs reconcile`: exit0, giữ manifest đầu r3.
- `node --check scripts/qa/day122-r3/visual-supplement.mjs` và `node scripts/qa/day122-r3/visual-supplement.mjs`: exit0; successor120 ID duy nhất, đối chiếu pin40 ảnh bổ sung.
- `acceptance-manifest-visual.json` và `acceptance-validation-visual.json`: bản nghiệm thu mới nhất, không thay manifest cũ; decision BLOCKED.
- `defect-ledger.json`, `register-insets.stdout.log`, `register-insets.result.json`: finding và oracle thất bại.
- `cleanup.json`, `provenance-validation.json`: PASS riêng, không nâng acceptance.
- `publication-seal.json`, `publication-validation.json`: integrity của hồ sơ sau writers dừng; không tương đương gate PASS.

QA APK r3 SHA256: bc8694ab01638d055ad4f7c398319bbee494da88e02231b8056f1cdaa98828a1, 172.969.649bytes. Production Day121 APK bất biến SHA256: 90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc.

## Điểm vào tiếp theo

Ưu tiên hoàn tất visual từ ảnh đã có và chụp bổ sung đúng vùng thiếu, rồi dựng entry flow cho bảy TalkBack journeys với collector/driver đã khóa và native permission sequence. Mỗi ca cần video/focus/action/outcome và logcat đúng thời gian; không mở lại chiến dịch driver tổng quát Day103. Không ghi thêm vào evidence r3 sau khi đã seal. Chỉ đọc entry Day123 khi Day122 đạt đúng contract.
