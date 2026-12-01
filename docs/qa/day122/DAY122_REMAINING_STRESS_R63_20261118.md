# Day 122 R63 — Ba ca stress Android còn thiếu

**Day 122 vẫn BLOCKED, Day 123 chưa mở.** Không đổi số liệu nghiệm thu visual: **99 PASS / 11 FAIL / 3 CAPTURE_REQUIRED** trên 113. R63 bổ sung bằng chứng cho màn Đơn nhận nuôi, chưa đủ để đóng cả ca stress.

## Kết quả

| Ca | Kết quả có thể xác nhận | Phần chưa chứng minh |
|---|---|---|
| My Adoption Requests | Lượt c1 đọc 12/12 thẻ và trạng thái tương ứng khi cuộn liên tục, không nhảy qua thẻ. Ảnh số 1–2 thể hiện trạng thái và hai hành động của đơn đầu; ảnh giữa xác nhận trạng thái dài và CTA xuống dòng; ảnh cuối có cả **Xem hồ sơ** và **Nhắn mái ấm** nằm trên thanh hệ thống. | R63 chưa có fixture màn trống/lỗi. Chưa chạm hai CTA của đơn cuối, không dùng ca này để chứng minh điều hướng. |
| Onboarding | R63 đầu lưu ảnh có toàn bộ tiêu đề, ảnh minh họa và phần đầu nội dung. Test gốc bác bỏ vùng cuộn edge-to-edge; local replay xác nhận phương án chỉ chạm trong phần giao với safe area. | c1 dừng trước khi cuộn: `uiautomator dump` báo `null root node` ở stderr dù exit 0, không có XML để đọc. Chưa có ảnh giữa form hoặc bổ sung bằng chứng IME. |
| Vet Map | Ảnh R63 có tiêu đề **Không hiển thị được bản đồ**; c1 chụp trạng thái **Chưa có quyền vị trí** và xác nhận vùng cuộn bên trong dịch chuyển phần mô tả, các tab vẫn ở đáy các ảnh đã xem. Hai trạng thái là fixture offline. | Chưa thấy đầy đủ nút trong thẻ. Lượt c1 hết thời gian stream PNG ADB trước khi hoàn tất. Chưa kết luận CTA bị che vĩnh viễn, và không tính làm bằng chứng quyền Android hoặc mạng live. |

## Kiểm chứng và giới hạn

- Cùng APK QA SHA-256 `c181d1b9d7e0105615d79a9f3be9e66df2ed0dfa01895b8e841374842ee25f1e`, Android API 35, 960×1704 px tại 480 dpi (320×568 dp), cỡ chữ hệ thống 2.0. Chỉ dùng chạm/cuộn Android thông thường; **TalkBack vẫn 0/7**.
- Offline pub/analyze/debug build exit 0; 26 test native metrics/ADB/lifecycle PASS; replay locator bản gốc RED exit 1, bản sửa GREEN exit 0. Hai lượt device đều exit 1 và giữ lỗi đầu, không chạy lượt thứ ba.
- [Biên bản R63](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/remaining-stress-r63-20261118.json>) ghim các ảnh/metrics/cây UI, log theo khoảng thiết bị và kết quả cleanup hai lượt. Gate gốc, cấu hình AVD gốc và 852 pin nguồn không đổi. Đọc lại cấu hình hai lần khớp trước khi dừng đúng clone và xác minh serial/cổng đã trống.
- Chỉ launcher, runner và tài liệu/evidence thay đổi; không chỉnh production, Supabase, dependency hay lockfile. Không suy rộng log của hai lượt này thành coverage toàn chiến dịch.

## Điểm tiếp theo

Phần độc lập có thể làm ngay là thêm hai fixture QA **trống/lỗi** trên chính màn Đơn nhận nuôi và kiểm tra CTA phục hồi. Không cuộn lại 12 đơn đã thu đủ. Với Onboarding/Vet, giữ nguyên lượt c1; bước sau cần bằng chứng readiness có XML đúng cửa sổ và từ replay/xác nhận geometry rằng đã đưa toàn bộ panel Vet vào vùng cuộn ngoài trước khi cuộn vùng trong. Không lặp recipe đã hết lượt correction. Các visual FAIL đã ghi, 7 journey TalkBack thật và phạm vi diagnostics còn thiếu vẫn phải giải quyết trước khi mở Day 123.
