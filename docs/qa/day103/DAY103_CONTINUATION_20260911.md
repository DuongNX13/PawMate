# Day 103 — Tiếp tục xử lý ngày 11/09/2026

**Kết luận: Android addendum vẫn BLOCKED; chưa mở Day 104/105.**

## Nguyên nhân lượt gần nhất dừng

Đây là **TEST_DEFECT của recipe**, không phải collector crash hoặc mất TalkBack. Sau ô “Địa chỉ gợi nhớ (không bắt buộc)”, TalkBack chuyển đúng tới bộ đếm “Còn lại 500 ký tự”. Recipe lại đòi focus thẳng tới “Áp dụng tọa độ”, nên dừng ở bước 10. Không xóa bộ đếm, bỏ assertion, thay driver hoặc sửa production để ép bài test xanh.

Bằng chứng gốc trong `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260910-0942-r3/`:

- `TB-focus-order-preflight/result.json`: BLOCKED, 10 actions attempted, đúng lỗi expected focus.
- `TB-focus-order-preflight-observer/command.json`: collector exit 0, không timeout.
- `TB-focus-order-preflight-observer/device/screen.xml.events.jsonl`: 10 sự kiện accessibility focus; sự kiện cuối uptime 655217, window 60, nhãn bộ đếm, focus=true.
- `TB-focus-order-preflight-video/result.json`: video decode exit 0; 23 frame được giải mã. Frame 20 đã xem trực tiếp: vòng focus xanh bao bộ đếm 0/500. Không dùng thời gian remux để đo deadline GPS.
- XML xác nhận Vĩ độ/Kinh độ/Địa chỉ là các EditText có hint đúng; không còn editable con riêng thiếu nhãn như trước. Chưa có proof nhập liệu/Confirm bằng TalkBack cho bản cuối.

## Đã sửa và kiểm chứng

1. Thêm đúng một bước focus bộ đếm vào `scripts/qa/day103/recipes/picker-focus-order.json`, giữ đầy đủ các bước Apply → status → Confirm → Hủy.
2. Thêm `Test-Day103FocusRecipeReplay.ps1`: đối chiếu từng sự kiện với XML focus thực, window, bounds, timestamp và nhãn/hint. Unicode được chuẩn hóa để so sánh chữ Việt tương đương.
3. Counterfactual bỏ bước bộ đếm: **RED exit 1 tại bước 10**. Recipe sửa: **GREEN exit 0 cho 10 bước đã ghi**. Bốn bước sau vẫn NOT_RUN; replay không phải lượt device mới và không chứng minh toàn journey PASS.
4. Bộ harness hiện có: **18/18 PASS, không skip**. Chỉ là kiểm tra local, không phải acceptance 15 case.

Evidence local: `output-evidence/ui-v033-v034-runtime/day-103/windows/focus-recipe-20260911-{red.stdout.log,red.stderr.log,green.stdout.log,green.stderr.log,result.json}`.

## Artifact và giới hạn

- QA final SHA256: `37914FEACD0A5EDF7B705A04D2656849D65BD056A2F228E7A2FC73C3C72D2AB7`.
- Production debug final SHA256: `2A70A6E88CEBDB96EB6B618D086BD568D0C294E869D5E8F4CA1837165D6EE19F`.
- Hai build debug thành công ngày 10/09. Lỗi wrapper nuốt `--debug` đã được chặn bằng guard và truyền `-Arguments` rõ ràng; không thay signing.
- Lần boot đầu bị hộp thoại hỏi gửi crash report cũ ngày 09/09 chặn. Chọn Don't send đã cho phép boot; không gửi crash report ra ngoài, không thay emulator/toolchain.
- Giới hạn device 120 phút bắt đầu 11:30:23, hết **13:30:23 ngày 10/09/2026 (+07)**. Không đặt lại đồng hồ khi tiếp tục ngày 11/09.
- Hiện không thấy emulator kết nối. Không có final cleanup artifact: chưa chứng minh restore settings/permissions hoặc xóa collector khỏi clone. Không dùng trạng thái process đã tắt để claim rollback PASS.

## Việc còn lại, theo thứ tự

1. Hoàn thiện offline contract liên kết từng action với focus/result và recipe nhập IME; validator hiện vẫn chưa đủ để nghiệm thu automated-native toàn matrix. Không đơn thuần đổi enum input_method thành hợp lệ.
2. Khi có lượt device mới được duyệt: khôi phục/kiểm chứng trạng thái clone còn dang dở trước; giữ driver, collector và APK đã khóa nếu hash không đổi.
3. Chạy recipe đã sửa (14 bước), kiểm tra 4 bước cuối và các thao tác nhập tọa độ, Apply, Confirm, Hủy bằng TalkBack. Một correction có evidence cho mỗi failure class; giữ failure đầu tiên.
4. Hoàn tất 9 case Android + 6 journey TalkBack trên artifact cuối; bao gồm permission grant chậm, denied forever, manual sạch, mất mạng/recovery thật.
5. Smoke production final, hai validator độc lập, scan log/PII, restore settings, đóng đúng process, freeze/hash evidence. Chỉ chuyển Day 104 khi addendum PASS.

Không chạy lại GPS hoặc đổi driver chỉ vì recipe thiếu một focus stop. Bài học này đã được đưa vào replay test cục bộ, không tạo thêm rule toàn cục.
