# Day 122 R57 — Dải cuộn ngang Bản đồ cứu hộ và Chat nhận nuôi

Kết luận: **5 PASS visual mới**, nâng tổng lên **88 PASS / 7 FAIL / 18 CAPTURE_REQUIRED** trên 113 ca. Day 122 vẫn **BLOCKED**, Day 123 **NOT_STARTED**. Không tính bằng chứng này là thao tác TalkBack, bản đồ trực tuyến hoặc nghiệm thu toàn bộ luồng.

| Màn | Viewport Android API 35 | Kết quả đối chiếu ảnh gốc và XML |
|---|---|---|
| P2-05 Bản đồ cứu hộ | 360×800, 390×844, 430×932 | Sau một lần cuộn ngang, hai chip cuối **24 giờ** và **7 ngày** hiển thị đầy đủ. Không kích hoạt chip, marker hay nút bản đồ. |
| P2-12 Chat nhận nuôi | 360×800, 390×844 | Sau một lần cuộn ngang, chip cuối **Thủ tục nhận nuôi** hiển thị đầy đủ; ô soạn vẫn trống, không mở bàn phím hoặc gửi tin nhắn. |

Launcher QA chỉ mở hai widget production với dữ liệu mẫu: P2-05 lấy fixture từ `day44_rescue_map_golden_test.dart` (canvas và vị trí giả lập trong launcher); P2-12 lấy fixture từ `day55_adoption_request_chat_golden_test.dart` (nguồn chat mẫu). Không dùng dữ liệu thật, backend, Supabase hoặc dịch vụ bản đồ. Kích thước viewport được cấu hình trên Android ở 480 dpi, không override trong Flutter.

## Thực thi và xác minh

- Build lần đầu dừng tại analyze do đường dẫn import của launcher. Giữ log gốc. Sửa đúng đường dẫn, chạy lại offline pub, analyze và debug build trên sandbox riêng: exit 0. APK QA có SHA-256 `e83a2b1ef410a7f459ac3ff22bf38185ef84278068b3eea8d6cce13e472b13ae`, khớp APK cài trên cả hai lượt.
- `Invoke-RescueChatR57.ps1 -Mode Fixture`: exit 0; bộ đo chấp nhận mẫu khớp và bác bỏ mẫu ngoài vùng, bị cắt hoặc không dịch ngang.
- `-Mode Device`: exit 1. Hai ca chat có đủ ảnh/XML. Ba ca bản đồ dừng **trước khi cuộn** vì locator thấy “Chưa thấy” ở bộ lọc lẫn marker. Giữ runner và ảnh/XML lần đầu.
- `-Mode MapCorrection`: giới hạn locator dưới đúng vùng bộ lọc, replay trên XML lần đầu rồi chỉ chạy lại ba ca bản đồ: exit 0. Không chạy lại chat.
- `reconcile-rescue-chat-r57.mjs`: exit 0; đối chiếu hash năm PNG đã xem, kích thước gốc, XML và lệnh thao tác; xác minh 852 source pins, các fixture, hash gate và cleanup. Bộ dò không tìm thấy dấu hiệu fatal/ANR/Flutter exception trong các khoảng log được ghim của **năm ca**, không đại diện toàn chiến dịch.
- Hai lượt thiết bị đều có hai mẫu đọc khớp sau khi hoàn nguyên; chỉ dừng đúng tiến trình thuộc lượt chạy. ADB sau đó không liệt kê thiết bị đang kết nối. Không đổi AVD gốc, mã production, lockfile hay gate chính.

Biên bản: `output-evidence/ui-v033-v034-runtime/day-122/rescue-chat-r57-20261118.json`. SHA-256: `596c546d256be90c5c390de54982617ccecdbdadfb7bee3985c9c450a84ae7ed`. Đọc theo chuỗi bằng chứng đã kiểm R55 → R56 → R57; không chỉnh manifest lịch sử.

## Còn lại

- Thu ảnh cho 18 ca. Đợt kế tiếp: P2-04 Chi tiết ca cứu hộ ở ba viewport, tập trung đoạn giữa: đặc điểm nhận dạng, tính cách/lưu ý khi có, và khu vực nhìn thấy lần cuối.
- 7 visual FAIL giữ nguyên, gồm blocker P1 Back trên Register/Write Review. Đề xuất deviation R54 chưa được áp dụng.
- TalkBack còn 0/7 có bằng chứng đạt yêu cầu; diagnostics toàn chiến dịch vẫn thiếu. Permission bổ sung đã có 5/5, không chạy lại trong R57.
