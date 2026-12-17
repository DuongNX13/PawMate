# Day 122 — Task B2: kiểm lại mức độ của ba ca visual

Phạm vi: Android API 35 offline, font scale 2.0, màn production qua launcher QA cục bộ. Không gọi Supabase hoặc backend thật. APK SHA-256 `6aa431f09267dad7460bdf4920af58f4f107c0de4a2a57d40d2acff14310291a`. Thao tác Android thông thường, không tính cho TalkBack.

## Pet Edit — P2, visual FAIL/open cho Day 124

- Ở 320×568/font 2.0, [ảnh trường giống với IME thật](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c6/ANDROID-STRESS-PetEdit-caret-1.png>) hiển thị đủ `Golden Retriever`; khi thêm hậu tố dài, trường cuộn ngang để giữ con trỏ trong tầm nhìn, và XML trả đúng `Golden Retriever QA`.
- IME ổn định ở y=855 trước và sau khi lấy cây giao diện, CTA cập nhật ở y=624…819; đã bấm khi bàn phím còn mở. [Ảnh kết quả](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c6/ANDROID-STRESS-PetEdit-saved.png>) hiển thị `QA PET SAVED: Golden Retriever QA` và IME đóng. Giữ FAIL lịch sử do từng cắt mép chữ; bằng chứng mới loại trừ chặn đọc/chỉnh/lưu trong thao tác B2, không dùng để tự đóng lỗi visual.

## Shelter Chat — P2, visual FAIL/open cho Day 124

- Từ trạng thái ban đầu, cuộn tới [ảnh trạng thái đầy đủ](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c2/ANDROID-STRESS-ShelterChat-status-1.png>): đọc được “Đang chờ phản hồi” khi chia hai dòng.
- Chọn “Soạn nhanh: Đặt lịch hẹn” tạo đúng draft, IME thật bắt đầu tại y=1491; nút gửi nằm trọn phía trên IME (y=1284…1428), và đã bấm đúng nút.
- [Ảnh tin đã gửi và IME đóng](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c2/ANDROID-STRESS-ShelterChat-delivery-3.png>) hiển thị bubble gửi màu teal, draft rỗng và nút gửi disabled; đây là xác nhận trên fixture offline, không phải xác nhận giao tin qua backend.
- Runner c2 ghi `INCONCLUSIVE` vì selector cũ đếm cả chip trả lời nhanh lẫn vùng tin nhắn. [XML checkpoint sau gửi](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c2/ANDROID-STRESS-ShelterChat-delivery-2.xml>) phân biệt vùng `android.view.View` chứa tin mới với `android.widget.Button` của chip; không sửa biên bản thô c2. Lỗi dấu/chữ trên chip và cách bố trí trạng thái ban đầu vẫn mở, nhưng không chặn đọc trạng thái hoặc gửi quick reply.

## Onboarding — P2, visual FAIL/open cho Day 124

- Ở 320×568/font 2.0, [ảnh sau khi cuộn](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c3/ANDROID-STRESS-Onboarding-overlap-6.png>) tái hiện một phần ô tên đi dưới status bar. Cuộn ngược đưa ô vào vùng bấm an toàn: y=307…541, status bar kết thúc y=97.
- [Ảnh đã nhập](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c3/ANDROID-STRESS-Onboarding-typed.png>) có giá trị `MochiQA` và IME thật (y=855). Đóng IME, chạm “Tiếp tục” tại y=1490, thấy [màn đăng ký QA với đúng tên đã chuyển](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/b2-native-20261120-c3/ANDROID-STRESS-Onboarding-register-draft.png>).
- Safe-area vẫn lỗi khi cuộn nhưng không chặn thao tác chính trong ca được giao; không kích hoạt điều kiện sửa production của Q2.

## Lịch sử runner và giới hạn bằng chứng

- Lượt đầu: ADB transport rớt trong khi kéo PNG, tệp 0 byte; clone dừng, không chứng minh được restore bên trong clone offline. Không có thao tác sản phẩm.
- c1: stream PNG đã hoạt động; kiểm tra tại chỗ tái hiện lỗi ghép runner làm mất helper `Tap` (RED), giữ đúng ranh giới helper thì parser/contract đạt (GREEN). Không có thao tác sản phẩm trong c1.
- c2: đã chạy Shelter Chat; Pet Edit mở IME thật nhưng key MOVE_END không đưa con trỏ đến cuối, nên giá trị nhập không khớp oracle. Onboarding đã cuộn nhưng dừng lấy ảnh trước vị trí che bởi status bar. Cả hai nguyên nhân trước hết thuộc harness, chưa phải kết luận lỗi sản phẩm. c2 xác nhận restore, dừng serial/port do lượt sở hữu và hash gate/AVD gốc không đổi.
- c3: Onboarding đã hoàn tất. Pet Edit chưa bắt đầu thao tác vì UI Automator trả exit 0 nhưng stderr báo chính xác `ERROR: null root node returned by UiTestAutomationBridge.`; sau đó không có XML để đọc. Kiểm tra chính sách đọc XML trên biên bản thật: cũ RED/1 → kiểm đúng ACK và null root GREEN/0, PowerShell parse/contract 0. Chỉ Pet Edit được chạy lại trong c4; lần đọc lại duy nhất chỉ áp dụng cho đúng dấu hiệu tạm thời null-root tại checkpoint.
- c4: sửa giống thành đúng `Golden Retriever QA` với IME mở. CTA thật đã enabled/clickable, y=624…819 trước IME y=855, nhưng runner tìm theo chữ vẽ “Cập nhật hồ sơ” chứ không theo nhãn accessibility chính xác “Cập nhật hồ sơ thú cưng”. Counterfactual dùng đúng XML c4: nhãn ngắn RED/1 → nhãn accessibility GREEN/0; parse/contract 0. Không lấy c4 làm proof đã lưu.
- c5: cây giao diện còn dùng tọa độ trước IME, dù lần đọc insets sau đó đã thấy IME y=855. c6 lấy mẫu insets trước/sau từng checkpoint, bỏ checkpoint chuyển tiếp; dùng checkpoint thứ hai an toàn và xác nhận lưu thật.

## C1 — PASS bộ ghi chạm Android, không tính TalkBack

- Trên clone API 35 do lượt test sở hữu, `getevent -v3 -lt` lắng nghe toàn bộ 13 node, không truyền đường dẫn node. Gửi đúng một cú chạm bằng emulator console. [Log thô](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/c1-all-node-20261120/getevent-all.txt>) ghi sáu `EV_ABS`, hai `SYN_REPORT`, một cặp tracking-ID mở/đóng cùng tọa độ x=14000, y=16000 trên `/dev/input/event2`. Khoảng 60,398130–60,469308 giây theo đồng hồ thiết bị, nằm trong cửa sổ dispatch 60,340000–60,600000 giây (khoảng chạm 71,178 ms).
- Biên bản thô `c1-result.json` giữ `BLOCKED` của validator đầu tiên vì đòi `BTN_TOUCH` bắt buộc. Inventory native xác nhận node cảm ứng này không hỗ trợ `BTN_TOUCH`; chính sách sửa vẫn đếm tất cả `EV_ABS`/ `BTN_TOUCH` và yêu cầu một lifecycle tracking-ID hoàn chỉnh, tọa độ đúng, đúng node, đúng thời gian và hai khung đồng bộ; chỉ đòi BTN khi thiết bị công bố hỗ trợ.
- Kiểm tra 2 fixture hợp lệ và 6 fixture từ chối đều đạt. [Biên bản đối chiếu C1](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/c1-native-reconciliation-20261120.json>) PASS trên chính log Android đã giữ nguyên, có hash từng artifact, xác nhận restore và dừng đúng clone; không cần gửi lại cú chạm. Không tính C1 vào 7 ca TalkBack.

**Trạng thái Day 122:** BLOCKED. Visual 104/113 PASS, 9/113 FAIL/open đều P2 (không còn visual P0/P1 mở theo bảng Q2/B2); quyền hệ thống 5/5; TalkBack 0/7. Không sửa gate gốc và không mở Day 123/124. Ca C3 đầu tiên là Home → Pet Detail → Back; phải có video, service bound, focus/action thực và kết quả điều hướng cùng lượt.
