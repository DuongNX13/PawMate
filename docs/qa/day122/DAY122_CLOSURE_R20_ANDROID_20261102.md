# Day122 R20 — Android Chat: 4/7 checkpoint, chưa nghiệm thu

Successor cập nhật 02/11: raw R20 đã được xuất bản dạng partial-failure read-only tại `publication-20261102-r20-terminal` (không sửa guard hoặc deadline, không native retry). Local diagnosis sau đó chứng minh lazy-scroll TEST_DEFECT bằng RED/GREEN; xem `DAY122_CHAT_SCROLL_LOCAL_FIX_20261102.md`. Các kết luận “chưa xác nhận” dưới đây là trạng thái tại thời điểm R20 dừng, được giữ làm lịch sử. Native retest của bản sửa mới vẫn NOT_RUN.

Trạng thái: **BLOCKED**; T003 active; Day123 **NOT_STARTED**. Task `pawmate-day116`, thread `019f69e9-57c5-74a2-b91e-1fc7f1f8ea73`.

## Kết quả đã xác nhận

- Envelope cố định 04:06:41–04:46:41Z ngày 02/11/2026, 40 phút gồm chuẩn bị và cleanup. Không gia hạn hoặc reset đồng hồ.
- Một build QA mới, một boot, một native entry, không native correction, không model/API call. Local harness 140 test PASS, syntax PASS trước chạy thiết bị; không dùng các kết quả này thay nghiệm thu native.
- APK QA: SHA256 `7e75f88495d3c303503497f452b85d14836caef4de19b4ce1d1c05ae91ff8a3e`, 173799045 bytes. Offline build thành công, 45 asset bắt buộc được kiểm tra.
- API35 serial `emulator-5556`, viewport logical 360×800. Runtime 04:21:19.683–04:21:51.626Z, exit 1; bốn checkpoint được ACK: adoption-profile, my-adoption-requests, shelter-chat, chat-quick-reply-draft. Ba checkpoint sau chưa chạy.
- Stage 4 qua kiểm tra IME trước/sau capture, Flutter inset 303 logical tương ứng 909 physical px. Ảnh thật cho thấy draft “Đặt lịch hẹn”, bàn phím mở và nút gửi không bị che. Đây là bằng chứng hẹp cho bản sửa chờ IME của R19, không phải PASS toàn bộ Chat.
- Tự xem riêng bốn PNG; không phải independent review. Ảnh sau Send không tồn tại, không được suy diễn bubble đã hiển thị.
- Tám bước finalization PASS. Cleanup 04:22:14.6097698Z ghi settings restore/readback, display, AVD config, owned PID, serial và ports đều PASS; shared ADB được giữ nguyên.

## First failure và chẩn đoán

Flutter assertion đầu tiên tại `day122_closure_journeys.dart:269`: `find.text('Đặt lịch hẹn')` không tìm thấy widget sau Send. Assertion ngay trước đó `source.sent == ['Đặt lịch hẹn']` đã qua: fixture nhận đúng lệnh gửi. Không có bằng chứng backend/live-send trong lane này.

Production `_MessageList` là ListView, header hồ sơ đứng trước message group. Ảnh stage 4 cho thấy message group ngoài vùng nhìn khi IME mở. **Giả thuyết**: finder đang đòi một widget chưa được dựng trong lazy scroll. Chưa có local reproduction có IME tương đương hoặc checkpoint sau Send để chốt TEST_DEFECT; không tự sửa production, bỏ assertion hay coi giả thuyết là kết luận.

Runtime terminal còn ghi `run-as: unknown package: com.pawmate.pawmate_mobile`, logcat exit 1. Phải giữ cả hai lớp lỗi; chưa xác nhận việc uninstall của Flutter driver có gây terminal polling failure hay không. Không dùng lỗi host cuối cùng để xóa lỗi assertion trước đó. Fatal-pattern scan/diagnostics cuối chưa hoàn tất, không claim zero error.

## Niêm phong chưa đạt — không được dùng manifest lịch sử

Đã tạo `visual-self-check.json` sau khi xem bốn PNG. Lệnh `node scripts/qa/day122-closure/close-r20.mjs` exit 1 tại deadline guard (`Date.now() < contract.deadline`). Lần đọc clock tiếp theo là 05:06:45Z: envelope đã hết hạn. Nguyên nhân clock gap/chậm phiên chưa được xác định; không gọi đó là thời gian CPU hoặc lỗi emulator.

Không sửa guard hoặc deadline để chạy lại. **R20 chưa có manifest/publication-validation/acceptance-validation hoàn chỉnh**. Cleanup receipt của runtime vẫn giữ nguyên và có giá trị phạm vi riêng; không được gọi R20 “sealed” hoặc Day122 PASS.

## Bước tiếp theo chính xác

1. Hoàn thiện read-only publication cho runtime đã dừng trong một scope bookkeeping riêng, giữ expiry và first failure; không mở lại emulator, không thay clock cũ, không sửa raw R20.
2. Reproduce local Chat ở 360×800 với viewInsets 303 sau quick reply. Kiểm tra provider message ID/body, scroll offset, lazy message group và draft-clear riêng. Nếu fixture đã nhận message nhưng bubble chưa được dựng: điều chỉnh QA scroll recipe có target xác định, rồi đòi bubble thực sự visible/hit-testable; không chỉ xóa finder.
3. Lưu RED trước/GREEN sau trên cùng regression test; kiểm tra cả hai lần gửi, IME và Back. Production chỉ đọc; phát hiện product defect phải qua deviation riêng.
4. Chỉ sau local proof và source pin mới cân nhắc một envelope native kế tiếp, không tái chạy R20. Không coi các fixture/widget action là TalkBack hoặc native typing.

Toàn Day vẫn thiếu nghiệm thu đầy đủ 113 responsive + 7 genuine TalkBack; 5 system supplemental, full-scroll và diagnostics chưa được miễn. Các proof R17/R19 và lỗi/cleanup lịch sử giữ nguyên. Không sửa Supabase, production UI/business logic, router, API, flags, lockfile, SRS hoặc gate Day122 gốc.
