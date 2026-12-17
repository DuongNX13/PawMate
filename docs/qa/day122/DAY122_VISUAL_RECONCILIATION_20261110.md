# Day 122 — Đối chiếu bằng chứng visual sau R27

**Day 122 chưa PASS; Day 123 chưa mở.** R27 hoàn tất bảy trường hợp visual trước đây dùng sai fixture/màn. Không mở lại nhánh TalkBack đã dừng sau khi lỗi focus tái diễn ở R26.

## Kết quả xác minh

- R27: Pet Detail ba viewport; Pet Edit và Report Review Sheet ở 360×800/430×932. 21 checkpoint có ACK; 10 PNG khác nhau đã được xem. Kiểm tra font 1.0 bằng fixture QA trên emulator thật; không thực hiện publish, quyền hệ thống hay TalkBack.
- R27: 11 Flutter test, 175 Node test, analyze sạch. APK QA SHA-256 `a2053644a250ad3a68dcf0ae348d8e0cad20cd45fc8a5ae4f6f563298cbc7668`. Driver cuối có `Failed to stop app` dù exit 0; đọc lại sau cleanup xác nhận không còn serial, tiến trình hay cổng do lượt chạy sở hữu. AVD, 852 source pins và gate gốc giữ nguyên. Không dùng kết quả quét log của R27 để miễn các khoảng diagnostics lịch sử còn thiếu.
- Đã xem đủ 16 ảnh của tám hàng stress (PM tự kiểm tra, không phải review độc lập). Kết quả đối chiếu 113 hàng: **78 visual PASS / 7 visual FAIL / 28 CAPTURE_REQUIRED**. Không còn hàng chờ phân loại visual, nhưng 28 hàng vẫn chưa đủ bằng chứng chấp nhận.

## Những gì cần xử lý

| Nhóm | Kết luận | Bước tiếp theo |
|---|---|---|
| Register / Write Review | 4 ảnh xác nhận nút Back hoặc tiêu đề chồng vùng status bar ở 360/430 | Kiểm tra native Back và tác động lên thao tác quan trọng để chốt severity; không sửa production trong Day 122 TEST. |
| Stress Pet Edit | Fixture dog/Golden Retriever lại dùng ảnh mèo; ảnh IME chỉ bao phủ ô tên và CTA | Dùng fixture đúng và chụp các vùng form còn thiếu ở font 2.0. Không dùng bản R27 font 1.0 để đóng ca này. |
| Stress Notifications | Header ở 320×568 hiện “Thông …”; source giới hạn một dòng và ellipsis | Xác định severity, kiểm tra accessible heading và các chip/nội dung còn ngoài ảnh. |
| Stress Shelter Chat | Chữ quick-reply đầu bị cắt phần dưới ở font 2.0; chip cao cố định 36dp. Composer vẫn ở trên IME trong ảnh đã lưu | Xác định ảnh hưởng tới thao tác, chụp đủ quick reply/chat/IME. Không nhầm với cuộn ngang bình thường của chip tiếp theo. |
| Năm stress còn lại | Onboarding, Vet Map, Rescue expanded, Rescue selected và My Requests thiếu checkpoint | Vet phải cuộn chính panel permission tới cả hai CTA; Rescue cần đúng trạng thái sau thao tác và trọn các nút; Onboarding/My Requests cần vùng giữa và trạng thái theo oracle. |
| Standard còn thiếu | 23 hàng thiếu checkpoint đã được định danh | Chỉ chạy các vùng còn thiếu, không lặp toàn bộ ma trận hoặc dùng lại envelope R27. |

TalkBack **0/7**, system permission/recovery **0/5** được nghiệm thu. R26 chứng minh sửa pointer propagation cục bộ không đủ để chuyển accessibility focus thật; không retry cùng lỗi để lấy kết quả xanh. Đây là ba lớp bằng chứng khác nhau: visual, thao tác TalkBack, và hành vi hệ thống.

Đã thêm target QA `mobile/integration_test/day122_permission_qa_app.dart` để tách nhánh system permission khỏi TalkBack. Target mở picker production và gọi `GeolocatorRescueLocationService` thật, không mô phỏng map/quyền và không lưu draft; chỉ báo kết quả sau Confirm. Analyze target sạch; 28 test hiện có của service/picker PASS. **Chưa build/cài hoặc chạy target này trên emulator**. Ca đầu tiên là `D122-PERM-02`: từ trạng thái chưa cấp quyền, chọn Deny trong Android Permission Controller, xác minh lỗi, nhập hai ô trống và Confirm; phải thu bằng chứng và đọc lại trạng thái sau cleanup.

## Bằng chứng

- `output-evidence/ui-v033-v034-runtime/day-122/publication-20261110-r27-terminal/`: acceptance visual có giới hạn, cleanup và manifest.
- `output-evidence/ui-v033-v034-runtime/day-122/reconciliation-20261110-visual/`: gap map 125 ID, queue, manifest và validation. Lệnh `node scripts/qa/day122-closure/reconcile-visual-20261110.mjs` exit 0, chỉ xác nhận đối chiếu visual. Các lượt gốc giữ nguyên.
