# Day 122 — Retest nút Quay lại sau sửa safe area (19/11/2026)

**Task A: PASS_FIX_RETEST_ONLY.** `D122-VIS-001` đã được sửa và kiểm lại trên Android API 35 ở cả bốn ca. Day 122 vẫn **BLOCKED**; Day 123/124 chưa mở.

## Phạm vi và bằng chứng hồi quy

- Đăng ký: cộng top inset của hệ thống vào vị trí nút Quay lại, giữ nguyên phần ảnh tràn viền. Viết đánh giá: hàng tiêu đề tiếp nhận top inset từ `SafeArea`. Không đổi CTA, đích điều hướng, hành vi gửi hoặc bố cục bàn phím.
- Widget test ban đầu: exit 1, 2 PASS / 4 FAIL; cả bốn lỗi là hitbox Quay lại nằm trong thanh trạng thái. [Log RED](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-geometry-baseline-20261119/flutter-red.stdout.log>).
- Cùng bài test với `--dart-define=D122_RETEST_BACK_INSETS=true`: exit 0, 6/6 PASS; bốn tệp hồi quy: exit 0, 20/20 PASS; analyze ba tệp: exit 0, không có lỗi. [Log GREEN](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-deviation-20261119/green.stdout.log>) · [Lệnh hồi quy và kết quả](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-deviation-20261119/regress.json>) · [Log analyze](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-deviation-20261119/analyze.stdout.log>).
- QA APK build và cài thành công, cùng SHA-256 `f953f4b1cea43ed0db6c6e72680b3a3dea0dc6e787d5069354a5aaad0429e32c`, 173.354.405 byte. Bộ đối chiếu xác nhận chỉ hai tệp production được duyệt khác baseline 852 mục. QA dùng dữ liệu tổng hợp, không tạo tài khoản và không gửi đánh giá.

## Kết quả Android API 35

| Mã ca | Mép dưới status bar → mép trên hitbox Back (px vật lý) | Nút Quay lại trong app | Phím Back Android (lần mở riêng) | IME hệ thống |
| --- | --- | --- | --- | --- |
| `ANDROID-P1-03-360x800` | 136 → 184 | Về đích Đăng nhập QA | Về launcher QA | Không thuộc ca |
| `ANDROID-P1-03-430x932` | 158 → 206 | Về đích Đăng nhập QA | Về launcher QA | Không thuộc ca |
| `ANDROID-P1-11-360x800` | 136 → 172 | Về Chi tiết phòng khám | Về Chi tiết phòng khám | Mép dưới ô nhập/CTA 1029/1383 < mép trên IME 1491 |
| `ANDROID-P1-11-430x932` | 158 → 194 | Về Chi tiết phòng khám | Về Chi tiết phòng khám | Mép dưới ô nhập/CTA 1380/1680 < mép trên IME 1788 |

Lượt cuối exit 0; bốn ảnh trước thao tác và hai ảnh IME được xem trực tiếp, khớp XML và số đo. [Biên bản đối chiếu kèm hash PNG/XML, lệnh và đích điều hướng](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-safe-area-retest-20261119.json>) — SHA-256 `60d32d9b71df68e61093a8e49900501eb58585ace31cbacc08d8ce5067c3496e`.

Giữ nguyên hai lượt hiệu chỉnh harness: [tiêu đề trùng tên nút tắt](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-deviation-native-20261119/terminal.json>) và [parser IME chưa nhận `visibleFrame`](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-deviation-native-20261119-c1/terminal.json>). Bộ lọc tiêu đề đã kiểm trên XML thực; parser cũ đỏ trên log thiết bị, parser mới đọc đúng 909 px và từ chối IME ẩn/sai kích thước. Không sửa production trong hai lượt hiệu chỉnh.

Cleanup đạt: hai readback thiết lập khớp trạng thái trước chạy, clone đã dừng, serial/cổng của lượt chạy không còn, AVD gốc và [gate gốc](<D:/My Playground/PawMate/docs/management/gates/D122-EXIT-20261020.json>) không đổi. Quét log lượt này không khớp mẫu fatal/ANR/lỗi platform channel; không thay chẩn đoán toàn Day 122.

## Tác động tới gate

Đối chiếu bổ sung bốn ca nêu trên thành 104 visual PASS / 9 visual FAIL / 0 chờ capture; giữ nguyên kết quả lịch sử 100/13/0. Lỗi P1 đã xác nhận `D122-VIS-001` đóng; chưa thể kết luận hết P0/P1 khi chín ca chưa chốt mức. Permissions 5/5 giữ nguyên; TalkBack 0/7, không kiểm trong lượt này. Chưa có addendum PASS.
