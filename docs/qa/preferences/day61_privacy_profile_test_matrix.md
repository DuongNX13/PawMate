# Day 61 Privacy Defaults / Profile Controls test matrix

| ID | Behavior | Evidence | Kết quả |
|---|---|---|---|
| D61-PRIV-01 | Policy mặc định fail-closed khi API chưa tải được | policy unit test | PASS |
| D61-PRIV-02 | P2-15 tải, sửa, lưu và giữ local draft khi save lỗi | provider/widget test | PASS |
| D61-PRIV-03 | Ẩn số nhà không làm hỏng nhãn khu vực không có số | policy unit test | PASS |
| D61-PRIV-04 | Rescue Create áp mặc định nhưng không ghi đè contact đã sửa | provider test | PASS |
| D61-PRIV-05 | Rescue Create chặn publish media tới khi xác nhận duyệt | provider/integration test | PASS |
| D61-PRIV-06 | Rescue Comment yêu cầu xác nhận trước khi gửi phone/media | widget test | PASS |
| D61-PRIV-07 | Adoption Chat yêu cầu xác nhận trước khi gửi phone/media | widget test | PASS |
| D61-PROF-01 | P2-16 hiển thị session thật và route P2-14/P2-15 | widget/router test | PASS |
| D61-PROF-02 | Toggle notification toàn cục và quiet-hours lưu authoritative | widget test | PASS |
| D61-PROF-03 | Save notification lỗi giữ giá trị cũ và báo lỗi phục hồi | widget test | PASS |
| D61-PROF-04 | Security/shelter ngoài v1 được ghi rõ, không giả lưu | widget test | PASS |
| D61-PROF-05 | Xóa tài khoản chưa có API nên không thực hiện phá hủy | widget test | PASS |
| D61-A11Y-01 | P2-15/P2-16 và chat sống ở 320dp, text scale 2.0 | widget regression | PASS |
| D61-ROUTE-01 | Hai route live đúng registry/auth contract | router focused | PASS |
| D61-VIS-01 | P2-15/P2-16 khớp golden 390x844 | golden 2/2 | PASS |
| D61-REG-01 | Full Flutter regression không có fail mới | 645 pass / 1 skip | PASS |
| D61-BUILD-01 | Android debug APK build thành công | build log + hash | PASS |
