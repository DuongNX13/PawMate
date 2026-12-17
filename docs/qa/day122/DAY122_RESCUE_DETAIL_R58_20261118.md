# Day 122 R58 — Phần giữa màn Chi tiết ca cứu hộ

Kết luận: **3 ca visual PASS mới**, nâng tổng lên **91 PASS / 7 FAIL / 15 CAPTURE_REQUIRED** trên 113 ca. Một ca mẫu bổ sung có lưu ý không nằm trong mẫu số 113. Day 122 vẫn **BLOCKED**, Day 123 **NOT_STARTED**.

## Kết quả đối chiếu

| Ca | Kết quả visual tại checkpoint giữa |
|---|---|
| P2-04, 360×800 | Đặc điểm nhận dạng và toàn bộ thẻ khu vực (tiêu đề, khu vực ước tính, mô tả bán kính, mũi tên) nằm trọn trong vùng cuộn, phía trên nút Bình luận cố định. |
| P2-04, 390×844 | Cùng tiêu chí; ảnh và XML độc lập ở cỡ này. |
| P2-04, 430×932 | Cùng tiêu chí. Quan sát nhỏ: “m.” xuống dòng riêng sau “500”; chữ không tràn hay bị cắt. Ghi nhận để chỉnh typography, không phải lỗi chặn ca hiển thị trọn thẻ. |
| Bổ sung, 360×800, có lưu ý | Thẻ “Tính cách và lưu ý” và câu mẫu hiển thị đầy đủ, không chồng lên thẻ bên cạnh; không cộng vào 113. |

Launcher QA mở cùng widget production và dữ liệu mẫu đã ghim của `ui_v031_rescue_case_detail_golden_test.dart`. Dữ liệu mẫu chuẩn có `behaviorHint: null`; biến thể bổ sung chỉ đổi trường này thành một câu tổng hợp. Kích thước Android API 35 được cấu hình trên thiết bị ở 480 dpi; không override trong Flutter. Chỉ tap vào launcher QA rồi cuộn dọc, không kích hoạt Bản đồ, Chia sẻ, Bình luận hay nút Back. Không gọi dịch vụ ngoài.

## Kiểm thử và bằng chứng

- Build lần đầu dừng ở analyze (exit 1): `copyWith` không nhận `behaviorHint`. Bản sửa truyền trường này qua constructor fixture và bộ kiểm build xác minh tương đương mẫu gốc khi để null. Offline pub, analyze và APK debug cuối exit 0. SHA-256 APK: `6a6673f6215193430823feefa67c32de6d31e87931d731f8d1977ae1bbe799f1`.
- Lượt thiết bị đầu exit 1: XML giữ đầy đủ nhãn dù thẻ khu vực còn bị cắt tại đáy vùng cuộn. Flutter cũng gộp nội dung của thẻ nhận dạng và thẻ lưu ý thành một node, khiến phép so hai bounds báo chồng lấn nhầm. Không tính ca nào từ lượt này; giữ nguyên ảnh/XML và log.
- Lượt sửa kiểm tra bounds theo đúng native ScrollView, phân biệt node gộp và dùng ảnh gốc để xét bố cục bên trong. Fixture exit 0: hai mẫu hợp lệ, năm tình huống bác bỏ và hai XML native bị cắt của lượt đầu được bác bỏ. Chạy thiết bị với cùng APK exit 0: bốn checkpoint sau hai swipe; đối chiếu trực tiếp cả bốn PNG.
- Publisher exit 0: xác minh 852 source pins, hash ảnh/XML, kích thước native, lệnh thao tác, bằng chứng đầu/cuối của ca gốc, hash gate và APK. Không phát hiện tín hiệu fatal/ANR/Flutter exception khớp bộ dò **trong bốn khoảng log R58-c1**, không suy rộng ra toàn bộ Day 122.
- Hai lượt kết thúc với hai lần đọc trạng thái khớp baseline, chỉ dừng tiến trình do lượt đó tạo. ADB sau cùng không liệt kê thiết bị. Không sửa production, cấu hình AVD gốc, Supabase, lockfile hoặc gate.

Biên bản: `output-evidence/ui-v033-v034-runtime/day-122/rescue-detail-r58-20261118.json`, SHA-256 `1470e51db96d542ee7ae140f67e5ede7e86abe01d241cf3f57a5d68b73232f4a`. Hàng đợi lịch sử và các biên bản trước giữ nguyên.

## Phần chưa đạt

15 ca cần ảnh: ba P2-08 thảo luận Cứu hộ, ba P2-13 Health Hub, bốn DT-04/DT-05 và năm stress. Bước tiếp theo là P2-08: dùng fixture 12 bình luận gốc, chụp tuần tự các đoạn cuộn có vùng chung để chứng minh không bỏ sót bình luận; kiểm tra nút Trả lời/menu và ô soạn cố định mà không gửi tin.

7 visual FAIL giữ nguyên, gồm lỗi P1 Back trên Đăng ký/Viết đánh giá. Đề xuất sửa chưa được áp dụng trong lane TEST. TalkBack 0/7 và diagnostics toàn chiến dịch vẫn chưa đủ; permission bổ sung đã có 5/5.
