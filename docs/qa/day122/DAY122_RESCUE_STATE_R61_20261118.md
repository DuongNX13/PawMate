# Day 122 R61 — Cứu hộ: đầu vùng cuộn và trạng thái

**Đã xử lý 4/4 khoảng trống ảnh: 2 visual PASS, 2 visual FAIL. Tổng: 99 PASS / 9 FAIL / 5 cần capture, trên 113. Day 122 vẫn BLOCKED; Day 123 NOT_STARTED.**

| Ca | Kết quả | Bằng chứng chính |
|---|---|---|
| DT-04 · 360×800 | FAIL | Đầu body khớp chính xác sau khi mở rộng; cuộn xuống lại vẫn thấy đủ năm hàng và “Thu gọn”, không bấm lần hai. Hai chỗ cắt chữ bên dưới. |
| DT-05 · 360×800 | FAIL | LuLu được chọn ngay ở đầu body; một lần cuộn cho thấy trọn thẻ, nút đóng và “Xem chi tiết”. Dòng mô tả thẻ “Báo mất” vẫn bị cắt. |
| DT-04 · 390×844 | PASS visual | Đầu body, trạng thái đã bung và toàn bộ năm hàng được kiểm trong cùng phiên. Dòng mô tả “Báo mất” và giống của Mây hiện đủ. |
| DT-05 · 390×844 | PASS visual | Tọa độ heading, subtitle và thẻ “Báo mất” không đổi khi chọn LuLu; nút “Xem chi tiết” hiện trọn khi cuộn. Không bấm điều hướng chi tiết trong lượt này. |

Ở cả bốn ca, thanh điều hướng 5 tab không đổi tọa độ giữa các checkpoint, tab Rescue được chọn và nằm trên vùng điều hướng Android. Ảnh dùng bản đồ và dữ liệu mẫu Day 119, không phải kiểm thử dịch vụ bản đồ hoặc Supabase.

## Lỗi hiển thị đã xác nhận

- `D122-R61-COPY-01`: tại 360×800, thẻ “Báo mất” nằm trọn trong màn nhưng chữ hiển thị “Gửi thông tin tìm kiếm thú cưng ng…” thay cho “Gửi thông tin tìm kiếm thú cưng ngay”; tái hiện trong cả DT-04 và DT-05. `rescue_home_screen.dart` giới hạn một dòng; node accessibility riêng vẫn đủ nhãn, nên chỉ kiểm XML sẽ bỏ sót lỗi này.
- `D122-R61-COPY-02`: tại 360×800, hàng Mây ở danh sách đã bung chỉ hiện “Mèo Anh lông ng…”. Ảnh 390×844 hiển thị “Mèo Anh lông ngắn”. Mức ảnh hưởng: mất chữ phụ trên màn nhỏ, không mất tên ca hay CTA. Đề xuất cho hai nội dung xuống dòng tự nhiên trong lane sửa UI, sau đó chạy lại 360×800, 390×844 và stress. Không sửa production trong lượt TEST.

Ngoài phạm vi verdict live: vòng chọn LuLu ở vị trí không có ghim dễ nhận thấy trên **ảnh map mẫu**. Router thật không truyền `mapPreviewAsset`; không suy diễn khiếm khuyết của fixture thành lỗi bản đồ production.

## Harness và xác minh

1. Lượt đầu exit 1. `uiautomator dump` và `screencap` phía Android thành công, nhưng `adb pull` trả exit 1 và PNG máy chủ 0 byte; các lệnh sau trả `device offline`. Không xác định được nguyên nhân sâu khiến transport rớt. Log lỗi và tệp rỗng được giữ. Đã chứng minh dừng đúng clone, serial/cổng trống và AVD gốc không đổi; **không** chứng nhận restore settings của clone offline đó.
2. Một lần correction dùng `adb exec-out screencap -p` để ghi nhị phân, không đổi APK, device model hay dữ liệu. Thu đủ bốn hành trình và khôi phục settings với hai lần đọc lại khớp. Runner exit 1 vì locator DT-05 đòi node riêng `LuLu`; Android gộp tên, giống, khu vực và trạng thái vào container chung của nút đóng và CTA. Không chạy lại emulator: replay hai XML thật xác nhận locator cũ RED, cách đọc theo container GREEN; đối chứng sai tên bị từ chối.
3. `node --test` cho native metrics, ADB observation và process lifecycle: 26 PASS. Fixture, replay, Flutter analyze launcher, build APK debug và publisher: exit 0. Publisher đối chiếu 16 PNG gốc đã xem, SHA-256 APK cài trên thiết bị và 852 source pins. Không phát hiện crash/ANR/fatal theo bộ dò trong **bốn khoảng ca R61-c1**, không thay bằng chứng toàn chiến dịch. Không chạy lại test ứng dụng đầy đủ hoặc dependency audit vì không thay code hay dependency sản phẩm.

Biên bản: `output-evidence/ui-v033-v034-runtime/day-122/rescue-state-r61-20261118.json`, SHA-256 `e28d65061bdd03e88d8803f3f01b852fb77a73ec8ec3c1793559863a2eb20215`. Gate gốc và cấu hình AVD gốc không đổi; ADB sau cleanup không còn thiết bị.

## Phần còn thiếu

- Năm visual stress cần capture: Onboarding, Vet Map, Rescue Expanded, Rescue Selected và My Adoption Requests. Ưu tiên hai stress Rescue để tận dụng fixture đã khóa, đồng thời giữ đúng oracle stress riêng.
- Chín visual FAIL gồm bảy mục trước và hai ca 360×800 mới; một lỗi copy chung ảnh hưởng cả hai ca. TalkBack thật còn 0/7; chẩn đoán toàn chiến dịch và acceptance khác chưa đủ. Không mở Day 123.
