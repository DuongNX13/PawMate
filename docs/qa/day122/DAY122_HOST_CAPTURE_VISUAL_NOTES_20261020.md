# Day122 — Host capture r2: ghi chú kiểm tra ảnh

Review mode: SELF_CHECK. Đây là kiểm tra chọn lọc trên ảnh gốc, không phải nghiệm thu đầy đủ 113 dòng hoặc independent review. Root: `output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2`.

## Quan sát đã đối chiếu

- `host-standard-390/036-ANDROID-DT-05-390x844-end.png`: card LuLu, nút đóng, Xem chi tiết và Xem thêm đều hiển thị; Xem thêm nằm trọn trên navigation. Nghi vấn nút bị navigation che không được xác nhận khi mở ảnh gốc. Không ghi product defect từ bản preview bị cắt.
- `host-standard-390/033..034` DT-04: trạng thái mở rộng có danh sách ca, Thu gọn ở ảnh cuối và navigation dưới đáy. Kiểm tra này không thay TalkBack hoặc kiểm tra mọi viewport.
- `host-standard-360/043..044` P1-01: CTA khuất một phần ở đầu trang nhưng hiện đầy đủ sau cuộn tới cuối. Chưa có bằng chứng CTA không thể thao tác.
- `host-stress-petedit/001-ANDROID-STRESS-PetEdit-top.png`: font 2.0, ảnh đại diện và nhãn form hiện; nội dung form cần cuộn. `002...end.png`: bàn phím Android thật đang mở, nút Cập nhật hồ sơ hiện trọn phía trên bàn phím; text CTA wrap hai dòng và không bị cắt.
- `host-stress-320rest/006-ANDROID-STRESS-RescueExpanded-end.png`: danh sách mở rộng đã xuất hiện; phần nội dung còn cuộn được, không dùng ảnh checkpoint sau action làm bằng chứng đã tới cuối trang. Caption Rescue trên năm icon là pattern enlarged-text trong `pawmate_bottom_nav.dart`, không tự kết luận sai layout từ khác biệt với font 1.0.
- `host-stress-320rest/008-ANDROID-STRESS-RescueSelected-end.png`: card ca được chọn xuất hiện; ảnh này chưa chứng minh CTA cuối card reachable sau cuộn, nên vẫn REVIEW_REQUIRED.

## Giới hạn bắt buộc

- Guard ảnh đen/đơn sắc chỉ phát hiện capture không hợp lệ; không phát hiện đầy đủ text overflow, thiếu content hoặc sai thiết kế.
- Chưa review độc lập từng cặp top/end của toàn bộ responsive rows; không chuyển hàng loạt runtime PASS thành visual PASS.
- Backend, map và clock trong các fixture được thay bằng test doubles. Không claim live GPS, network, API hoặc Android permission từ những màn này.
- Chưa xác nhận product defect mới; không sửa production trong lane TEST.
