# Day122 R56 — Lịch nhắc và bộ lọc Thông báo

Kết luận: bổ sung **3 PASS về hình ảnh**; tổng **83 PASS / 7 FAIL / 23 CAPTURE_REQUIRED** trên 113 hàng. Day122 **BLOCKED**, Day123 **NOT_STARTED**. Không tính các ảnh này là TalkBack hoặc nghiệm thu tương tác đầy đủ.

| Ca | Bằng chứng Android API35 |
|---|---|
| ANDROID-P1-14-360x800 | Sau cuộn, chữ **CN** và số **29** hiện trọn vẹn, cùng cột và nằm trên danh sách Lịch hôm nay. |
| ANDROID-P1-15-360x800 | Sau cuộn, chữ **Cứu hộ** và toàn bộ vùng điều khiển hiện đầy đủ; không chọn bộ lọc. |
| ANDROID-P1-15-390x844 | Cùng tiêu chí với 360×800, kiểm tra độc lập trên viewport 390×844. |

Đối chiếu PNG gốc và XML trước/sau. Mỗi ca xác minh dải dịch ngang, tiêu đề không dịch dọc, và thao tác duy nhất sau khi vào màn là một swipe theo tọa độ neo từ XML. Ảnh Notification ở cuối dải có thể cắt mục đầu bên trái theo thiết kế cuộn; không cắt mục cuối đang nghiệm thu.

## Thiết lập và xác minh

- Dùng QA APK `6163590f9cad443a42b2901c8affe6859191b59cf4fd3451795a9ca187f6d57a`, cùng hash trên hai clone API35. Launcher mở production widget với fixture Day28 đã đối chiếu mã nguồn, không override viewport trong Flutter, không gọi cloud. Không sửa production, Supabase, lockfile hoặc gate.
- `node scripts/qa/day122-closure/build-horizontal-r56.mjs`: offline pub, analyze và debug build exit 0; SHA của lockfile không đổi.
- `Invoke-HorizontalR56.ps1 -Mode Fixture`: exit 0, 3 kiểm tra dương và 6 tình huống âm bị từ chối.
- `-Mode Device`: exit 1; hai ca Thông báo đủ checkpoint. Lịch nhắc dừng trước swipe vì selector harness chờ “Tất cả lịch nhắc” thay vì “Lịch hôm nay”. Bảo toàn XML, ảnh và biên bản lỗi của lượt đầu.
- `-Mode CalendarCorrection`: exit 0; replay đọc đúng tiêu đề và vẫn bác bỏ trạng thái **29** bị cắt, sau đó chỉ chạy lại một ca Lịch nhắc. Không build hoặc chạy lại hai ca Thông báo.
- Publisher lần đầu exit 1 vì đọc XML của Lịch nhắc từ nhầm thư mục R56 thay vì R56-c1 (`ENOENT`); sửa đúng cách đọc file và chạy lại **validator**, không chạy lại thiết bị. Publisher cuối exit 0, xác minh 852 source pins, hash ba PNG, lệnh swipe, mốc log thiết bị và cleanup.
- Không có tín hiệu fatal/ANR/Flutter exception khớp bộ dò trong ba khoảng chạy đã ghim. Cả hai lượt restore được hai mẫu đọc khớp snapshot liên tiếp và chỉ dừng serial/process do lượt đó tạo. Không suy rộng log ba ca ra toàn chiến dịch.

Biên bản: `output-evidence/ui-v033-v034-runtime/day-122/horizontal-r56-20261118.json`, SHA-256 `4c87e414b13fc733246a162183a1935b59684c0e66aeff69a2a18ea84cc18395`. Áp dụng delta R55 rồi R56 lên hàng đợi lịch sử; không chỉnh manifest lịch sử hoặc gate `D122-EXIT-20261020.json`.

## Còn lại

23 ca cần bằng chứng ảnh; 7 FAIL visual vẫn giữ nguyên. Lỗi gọi Back P1 trên Register/Write Review, TalkBack 0/7 và diagnostics toàn chiến dịch vẫn chặn nghiệm thu. Lượt kế tiếp có thể gom 5 ca dải ngang: P2-05 (3 viewport) và P2-12 (2 viewport), với fixture và ranh giới riêng từng ca. Không lặp lại permission bổ sung 5/5 hoặc nhánh thử TalkBack đã hết lượt.
