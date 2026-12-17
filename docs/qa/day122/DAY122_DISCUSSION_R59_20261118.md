# Day 122 R59 — Cuộn danh sách Thảo luận Cứu hộ trên Android

**3 ca visual PASS mới; tổng 94 PASS / 7 FAIL / 12 CAPTURE_REQUIRED trên 113 ca.** Day 122 vẫn `BLOCKED`; Day 123 vẫn `NOT_STARTED`.

| Ca P2-08 | Ảnh gốc + XML | Kết quả |
|---|---:|---|
| 360×800 | 9 cặp | Đủ 12 bình luận, không bỏ đoạn giữa; ô soạn cố định. |
| 390×844 | 8 cặp | Đủ 12 bình luận, không bỏ đoạn giữa; ô soạn cố định. |
| 430×932 | 7 cặp | Đủ 12 bình luận, không bỏ đoạn giữa; ô soạn cố định. |

Launcher QA dùng `RescueCommentScreen` và fixture gốc `pumpDay118Discussion`. Thứ tự `0, 1, 10, 11, 2, 3, 4, 5, 6, 7, 8, 9` phản ánh cách xếp theo mã khi các bình luận cùng timestamp. Mỗi cặp ảnh liên tiếp có bình luận chung dịch chuyển lên; mỗi bình luận có ít nhất một ảnh thấy trọn nội dung, Trả lời và menu. Ô soạn trống, nút Gửi bị vô hiệu hóa, không bật bàn phím. Đã đối chiếu 24 ảnh. Phần bình luận ở rìa vùng cuộn có thể hiện một phần; không có bình luận nào chỉ được thấy một phần trong tất cả ảnh.

## Kiểm thử và bằng chứng

- Build đầu dừng ở analyze (exit 1) do thiếu import của launcher QA. Sau sửa, offline pub, analyze và build APK debug đều exit 0. SHA-256 APK: `a8dca2a2a3f5d006e1270bedce873aac724fcd730c8ab115db069622b4073b6d`.
- Lượt thiết bị đầu exit 1 trước khi cuộn: cây UI xuất hai node cho cùng một ô nhập. Giữ nguyên ảnh, XML và log đầu tiên. Bộ kiểm tra sửa nhận đúng node nhập có thể bấm và kiểm tra quan hệ với node bao cùng bounds. Fixture exit 0, gồm 7 kiểm tra và phát lại ba XML native của lượt đầu. Không suy ra nhãn TalkBack từ việc nhận diện node.
- Lượt thiết bị sửa dùng cùng APK, exit 0. Lượt gọi publisher đầu bị từ chối vì truyền hash JSON checkpoint thay vì hash PNG từng ảnh; không có file kết quả được ghi. Lệnh với đúng 24 hash PNG exit 0, kiểm lại 852 source pins, APK, từng cặp ảnh/XML, khoảng log, thao tác cuộn và cleanup. Không thấy tín hiệu fatal/ANR/Flutter error theo bộ dò **trong ba khoảng log R59-c1**; đây không phải diagnostics toàn chiến dịch.
- Cả hai lượt đọc lại settings khớp baseline và dừng đúng emulator do lượt chạy tạo. ADB sau cùng không liệt kê thiết bị. Không sửa production, lockfile, AVD gốc, gate hay Supabase.

Biên bản: `output-evidence/ui-v033-v034-runtime/day-122/discussion-r59-20261118.json`, SHA-256 `e242d1ba206389a5bdec4c553a7ac55a5523c697314b1f97224acdb3504fc902`.

## Còn thiếu để đóng Day 122

- 12 visual cần chụp: ba P2-13 Health Hub, bốn DT-04/DT-05 và năm stress. Ưu tiên P2-13: chứng minh cuộn dọc qua nhóm công cụ, nhắc nhở và bài viết; chứng minh tới cuối dải bộ lọc ngang bằng ảnh cùng viewport.
- 7 visual FAIL giữ nguyên, gồm lỗi P1 Back trên Đăng ký/Viết đánh giá chưa sửa trong phạm vi TEST. TalkBack 0/7; 5/5 kiểm tra quyền bổ sung đã có, không thay thế TalkBack hay diagnostics toàn chiến dịch.
- R59 chỉ xác minh bố cục và cuộn với dữ liệu mẫu; không xác minh thao tác Trả lời/menu, nhập liệu, gửi, backend hay TalkBack.
