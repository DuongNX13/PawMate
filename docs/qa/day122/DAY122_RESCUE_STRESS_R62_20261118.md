# Day 122 R62 — Cứu hộ ở 320×568 và cỡ chữ 2.0

**Hai ca được chốt visual FAIL. Tổng 113 ca: 99 PASS visual, 11 FAIL visual, 3 còn thiếu ảnh. Day 122 BLOCKED; Day 123 chưa mở.**

Hai ca dùng dữ liệu dài Day 119 trên Android API 35: Mochi với tên, giống và mô tả dài, cùng bốn ca khác. Launcher QA dùng màn Cứu hộ thật và nguồn dữ liệu tổng hợp, không thay code production. Emulator đọc lại `960×1704 px` ở `480 dpi`, `font_scale=2.0`. Không dùng TalkBack hay giả lập hiệu ứng TalkBack; thao tác trong lượt này là cảm ứng Android thông thường.

| Ca | Thao tác đã chứng minh | Kết quả hình ảnh |
| --- | --- | --- |
| `ANDROID-STRESS-RescueExpanded` | Bấm Xem thêm, cuộn đủ Mochi/Mực/Bông/Nắng/Mây, bấm Thu gọn; danh sách thực sự quay về hai mục. Hàng Mochi đọc được qua ba ảnh cuộn nối tiếp. | FAIL `D122-R61-COPY-01`. |
| `ANDROID-STRESS-RescueSelected` | Bấm marker đúng Mochi, thấy thẻ đúng nội dung, nút đóng và CTA Xem chi tiết qua các ảnh cuộn. Chưa bấm CTA, chưa chứng minh điều hướng hay đóng thẻ ở font 2.0: runner dừng vì vẫn yêu cầu hàng Mochi phải vừa một ảnh ở danh sách bên dưới thẻ. | FAIL `D122-R61-COPY-01`; thao tác chưa nghiệm thu đầy đủ. |

## Lỗi đã tách riêng

- **Ứng dụng — `D122-R61-COPY-01`:** Dòng phụ của **Báo mất** chỉ hiện “Gửi thông tin…” dù toàn bộ thẻ nằm trọn trong vùng nhìn thấy. Source giới hạn một dòng với `TextOverflow.ellipsis`. Đây là lỗi đã gặp tại 360×800, nay tái hiện ở stress 320×568 — không phải lỗi vị trí thanh nav và không phải mất chữ do đang cuộn. Đề xuất sửa trong lane FIX/RETEST: cho dòng phụ wrap ở màn hẹp/cỡ chữ lớn; retest cả hai trạng thái và giữ nguyên nút Báo mất, kích thước chạm, map và thanh 5 tab.
- **Harness — `TEST_DEFECT`:** Lượt đầu dừng ở hàng Mochi vì yêu cầu cả hàng phải vừa một viewport; trong ca đã chọn, collector mất mốc thẻ khi cả hai nút trong thẻ nằm ngoài viewport. XML/PNG gốc chứng minh hàng có thể đọc qua nhiều ảnh cuộn chồng nhau và container đúng tên vẫn có mặt ở `selected-5`. Replay cũ RED, bản đọc đủ đầu–giữa–cuối và nhận diện container đúng tên GREEN; đối chứng thiếu đáy/sai tên bị từ chối. Chỉ chạy một lượt correction, không đổi APK hoặc production.

Thanh nav trong các checkpoint Home có đúng năm tab và không đổi tọa độ; Rescue dùng biểu tượng khiên gốc. Bản đồ là ảnh mẫu, không dùng để kết luận về dịch vụ map, quyền truy cập cloud hoặc vị trí ghim trên production.

## Kiểm tra và khóa bằng chứng

- Build lần đầu dừng trước khi build do launcher stress contract không nằm trong danh sách baseline cũ. Bản sửa pin tệp này riêng, không hạ tiêu chí source. Offline pub, analyze launcher và tạo APK debug đều exit 0; SHA-256 trên thiết bị khớp `b328fbd27fe5c7120aaff375118e65a0cdb83d9e2c2878674929be7e38d99c76`.
- `Invoke-RescueStressR62.ps1 -Mode Device` exit 1 (hai lỗi locator); correction `-Mode Legacy` exit 1 và `-Mode Candidate` exit 0; correction `-Mode Device` exit 1 (Expand đủ thao tác, Selected còn cùng lỗi một ảnh). Không chạy lượt device thứ ba. `node --test` native metrics/ADB/lifecycle 26 PASS, không skip. `reconcile-rescue-stress-r62.mjs` exit 0 sau khi đọc đúng journal chứa lifecycle event lẫn ADB command, và xác minh native Switch checked + kết quả chạm thay vì yêu cầu cờ clickable cho tap theo tọa độ. Không dùng kết quả Switch này làm chứng cứ kích hoạt bằng TalkBack.
- Đã xem và pin 16 ảnh, đối chiếu 852 tệp nguồn, restore settings hai lần đọc khớp ở cả hai lượt, dừng đúng emulator của lượt chạy, không còn serial/cổng 5556–5557. Không thấy chữ ký crash/ANR/fatal trong bốn khoảng log có đánh dấu; không ngoại suy ra toàn chiến dịch. Không chạy toàn bộ test ứng dụng hoặc audit phụ thuộc vì không đổi production/dependency.
- [Biên bản R62](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/rescue-stress-r62-20261118.json>), SHA-256 `50f820200f2739e433f25cf65da22d1734f2b877a151579854aebaef2b88019f`.

## Ranh giới nghiệm thu

Ba ảnh còn thiếu là Onboarding (IME/CTA), Vet Map (location denied/map lỗi), và My Adoption Requests (nội dung dài). Ngoài hàng đợi ảnh, cần sửa/retest các visual FAIL, xử lý bước mở chi tiết/đóng thẻ Rescue stress chưa chứng minh, chạy 7/7 TalkBack thật (hiện 0/7) và hoàn tất phạm vi native diagnostics. Không mở Day 123. Giữ gate Day 122 gốc, AVD gốc và bằng chứng lịch sử.
