# Day 122 — Pet Edit: ảnh đúng, phát hiện lỗi hiển thị Android

**`ANDROID-STRESS-PetEdit` vẫn FAIL.** Bản QA đúng fixture đã hiển thị avatar chó và đủ bảy trường trên Android API 35, 320×568 dp, font hệ thống 2.0. Kiểm ảnh gốc cho thấy ký tự cuối bị cắt ở trường Giống loài. Android IME đã mở, nhưng ca kiểm thử không chứng minh form dùng được khi IME mở/đóng. Không tăng số visual PASS, không tính TalkBack, không sửa production.

## Phân loại theo lớp bằng chứng

| Hạng mục | Kết quả và bằng chứng |
| --- | --- |
| Mã nguồn / artifact | `flutter pub get --offline --enforce-lockfile`, analyze entry và `flutter build apk --debug --no-pub --target=integration_test/day122_pet_edit_stress_native_test.dart` đều exit 0. Kiểm ZIP: 655 entries, 55 Flutter assets, gồm `AssetManifest.bin`. SHA APK `f0d64452317c01547866040bfdbca35d10fb5413484b06975bd69e68d0d1af36` khớp APK cài; 852 source pins khớp trước/sau. Gradle có log lỗi cache Kotlin khác ổ đĩa nhưng kết quả build và kiểm APK hợp lệ; giữ log gốc, không coi build là không có cảnh báo. |
| Fixture | [Ảnh avatar](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c2/frame-1.png>) là chó, [ảnh chọn loài](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c2/frame-3.png>) hiển thị `Chó`. Lỗi fixture ảnh mèo cũ không còn tái hiện. |
| Form, IME đóng | Tám PNG gốc 960×1704 đã được kiểm trực tiếp; thứ tự: avatar, tên, loài, giống, ngày sinh, cân nặng, màu lông, microchip. Mỗi trường có checkpoint riêng; không đòi cả form phải cùng xuất hiện trong một khung hình. [Ảnh trường giống](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c2/frame-4.png>) cho thấy nét cuối của chữ `r` trong `Golden Retriever` cắt sát mép nội dung trường dù bộ điều khiển giữ đúng giá trị. Đề xuất theo dõi `D122-PET-EDIT-STRESS-01`; chưa phân mức độ P0/P1. [Ảnh cuối form](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c2/frame-8.png>) chứng minh nhãn Microchip xuống dòng nhưng vẫn hiện đủ; CTA hiện đầy đủ trên hai dòng trong tám ảnh. |
| IME thật | `ImeTracker.onShown` xác nhận IME bật cho đúng PID app. Flutter đạt phép kiểm inset dương, sau đó thất bại tại kiểm tra top của trường tên: `-1.17 dp`, yêu cầu `≥27.0 dp` theo viewport của scroll. Không có ảnh `ime-open` / `ime-closed`; chưa kết luận CTA bị che hay chắc chắn là lỗi sản phẩm ở nhánh IME, vì chỉ kiểm một cách scroll tới trường. Tiếp theo cần chụp trước assertion và kiểm thêm đường cuộn thật; không nới oracle hoặc thay IME thật bằng fake. |
| Diagnostics | Driver exit 1 và ghi Flutter TestFailure trước khi driver gỡ APK. Lỗi host `run-as: couldn't stat` sau đó là hậu quả, không phải lỗi đầu tiên của UI. Log cuối thiếu mốc BEGIN do chỉ lấy tối đa 4.000 dòng sau chạy; không claim phủ toàn thời gian hay zero fatal. Với lượt tiếp theo, mở logcat stream trước dispatch, đánh dấu khoảng thời gian trên thiết bị và nối verdict với lỗi Flutter đầu tiên. |
| Cleanup | Bản clone đã được khôi phục display/font/accessibility/Wi-Fi/airplane settings và đọc lại khớp; package QA không còn; PID/serial/ports do lượt chạy sở hữu đã đóng. AVD gốc giữ hash config. Đây là cleanup thiết bị PASS, không thay thế diagnostics/acceptance. Không tác động Supabase. |

## Các lượt chạy và bằng chứng

1. [Lượt đầu](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native/device-result.json>) dừng trước khi cài vì AVD gốc đã có PawMate. Không xóa dữ liệu hiện có. Chuyển sang clone config-only/offline.
2. [C1](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c1/runtime-result.json>) thu và xác minh avatar; dừng do race giữa `test -f` và `cat` sau ACK. RED exit 1 khi khôi phục hành vi cũ; GREEN exit 0, 10/10 kiểm tra transport. Bộ thu mới chỉ coi lỗi thiếu đúng pathname là chờ; vẫn báo lỗi khi sai quyền, package, transport hoặc JSON.
3. [C2 — kết quả runtime](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c2/runtime-result.json>) thu 8/10 checkpoint (có SHA ảnh), không tái hiện race C1. [Kết quả restore/cleanup](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-native-c2/device-result.json>). 65/65 kiểm tra checkpoint, APK, metrics và process lifecycle qua ở local; không dùng để thay bằng chứng runtime.

| Artifact C2 | Byte | SHA-256 |
| --- | ---: | --- |
| runtime-result.json | 4.539 | `4c5dbea7da60b7ae6f47327d9a0d361e204cc6e863cdb4581a1514fa4f6156cd` |
| device-result.json | 3.583 | `cf0064f0d899980f8c8c5799b5122f3d25da521be280e11c55ed0477b2aa2213` |
| frame-4.png | 115.727 | `97ebfaf411fcfc98c027fd61a217cbd7c624627f67655c9e5431f10e1f156581` |
| frame-8.png | 109.280 | `0c7873bce2c648164ba816ab89dd013ba49a8cd1f7e8e2714cd23c02fe528023` |

**Gate giữ nguyên:** 100/113 visual PASS, 13 FAIL; 5/5 permission trong nhóm đã chạy; TalkBack 0/7; Day 123 NOT_STARTED. Bằng chứng mới thay lý do pending của riêng Pet Edit nhưng không thêm row, không cấp PASS. Gate gốc còn SHA `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`. Vòng phụ thuộc P1 Auth/Vet vẫn đòi hỏi deviation FIX/RETEST riêng, không thuộc lane TEST này.
