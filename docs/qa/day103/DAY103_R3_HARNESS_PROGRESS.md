# Day 103 — R3: kết quả harness và giới hạn nghiệm thu

## Kết luận

**PARTIAL — Day 103 chưa PASS.** Không sửa gate gốc hoặc mở Day 104/105.

Evidence root: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260907-152224-r3`.

## Đã thực hiện và xác minh

- Recorder: sửa cách truyền argument bằng ProcessStartInfo.ArgumentList và dùng no-window/no-control. Lượt hybrid cuối kết thúc exit 0; ffprobe đọc được video 1080×2400, 118 frame, 180.866722 giây. Không suy diễn rằng video này chứng minh thao tác.
- Collector: yêu cầu package không tồn tại để kiểm tra nhánh âm tính. PID 4138 ghi ROOT_NOT_READY sau 5013ms, ghi package thực đang che mặt trước, FINISHED exit 2, host không timeout. Không báo READY giả hoặc ném fatal kiểu lỗi 137 cũ trong kết quả command này.
- Acceptance validator: 13/13 test tổng hợp đạt; từ chối thiếu case, trùng case, hash sai, thiếu video/focus event, collector nonzero, action chưa review, input ACTION_CLICK, verdict INCONCLUSIVE, timestamp sai và path ra ngoài evidence root. Đây là test validator, không phải 13 testcase sản phẩm.
- Retained harness validation: 8/8 điều kiện đạt, exit 0; kết quả tại `retained-harness-validation.json`.

## Chưa đủ bằng chứng

- Lượt hybrid sau input override vẫn kết thúc ở launcher với focus “Kiểm tra TalkBack”; không có sự kiện focus/click của PawMate trong log collector. Chưa chứng minh người dùng đã thực hiện cử chỉ trong phiên này; không gán nguyên nhân cho app hoặc người dùng.
- User đã xác nhận click và Back hoạt động khi TalkBack OFF. Kết quả này không thay canary ON/OFF có video và counter oracle.
- Chưa hoàn thành sáu TalkBack journeys hoặc matrix cuối 15 case/subcase. Không dùng kết quả service enabled hay click tự động thay thế.
- Validator mới kiểm tra tính đầy đủ/integrity của từng artifact được khai báo; không tự xác nhận nội dung video hoặc sự thật của reviewer. Chưa thay thế provenance/cleanup validator độc lập.
- Chưa hoàn tất cleanup: emulator clone serial5556 vẫn chạy, settings TalkBack đang bật. Owner mới: `touch-input-correction/owner-after.json`, launcherPID29652. Không dừng ADB server hoặc emulator khác.

## Ranh giới tiếp tục

Quyền tự làm không tự thay đổi hợp đồng human-native-emulator gesture hoặc reset correction budget đã dùng. Hướng input hiện tại chưa đủ oracle; không lặp vô hạn hoặc claim PASS. Có thể tiếp tục các kiểm thử harness/provenance tự động độc lập. Muốn thay thế nghiệm thu cử chỉ bằng keyboard/action automation phải duyệt deviation cụ thể và giữ phần không tương đương ở trạng thái chưa được chứng minh.
