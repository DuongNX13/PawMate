# Day 103 — Android gRPC/TalkBack tranche, 15/09/2026

**Decision: BLOCKED/PARTIAL. Day 104 và Day 105 chưa bắt đầu.** Không có nghiệm thu 15/15 case trong tranche này.

## Đã chứng minh

- QA APK được tái sử dụng theo hash SHA-256 `37914FEACD0A5EDF7B705A04D2656849D65BD056A2F228E7A2FC73C3C72D2AB7`; production source và protected paths không thay đổi.
- Driver chạm trực tiếp qua Android Emulator local gRPC đã điều khiển TalkBack thật; canary mở picker có gesture status 0, sự kiện accessibility focus/click và sheet hiện ra. Đây là proof đường input, không tự động biến 15 case thành PASS.
- Tranche `closure-20260915-1110-r3` đã hoàn tất 18/18 action oracle của TB-06 (Hủy picker, focus quay về launcher). Video decode được nhưng vẫn cần review hành vi/action để thành acceptance PASS.
- Tranche `closure-20260915-1200-r3` chạy TB-05 hai attempt. Attempt c1 dừng tại `TARGET_NOT_UNIQUE` ở Vĩ độ. Sau đúng một correction recipe, c2 dừng tại action 8: `TARGET_NOT_ACCESSIBILITY_FOCUSED` cho “Nhập tọa độ thủ công”. Raw gRPC action 8 trả status `0`, nhưng collector ghi `TYPE_VIEW_ACCESSIBILITY_FOCUSED` quay về “© OpenStreetMap contributors”, không phải target. Không hạ oracle hoặc retry tiếp cùng class.
- Cleanup c2 ban đầu lỗi parser vì package snapshot của fresh install chưa có runtime permission entry. Runner đã sửa để diễn giải requested-but-absent là denied/no-flags; cleanup chạy lại exit 0. `final-device-cleanup.json` xác nhận settings, network, quyền, collector, owned serial, original AVD và protected files đều PASS. Test harness local 32/32 PASS; PowerShell parse PASS.

## Bằng chứng và giới hạn

- First failure c1/c2, raw driver, XML, events, video và cleanup ở `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260915-1200-r3/`.
- TB-05 không có proof nhập đủ tọa độ → Apply → Confirm trong acceptance run; verdict `BLOCKED`, không gọi product defect khi chưa phân tách được focus/scroll/harness.
- TB-04 permission-denied vẫn bị setup/dialog blocker ở tranche 1110. TB-01/02/03 và AER-01…08 không được tái nghiệm thu trong tranche 1200; evidence cũ giữ lịch sử, không cộng nhiều run thành một matrix cuối.
- Chưa tạo acceptance manifest 15 case mới và acceptance validator chưa PASS. Cleanup PASS chỉ chứng minh rollback, không phải Day103 PASS.
- Đồng hồ input 30 phút của tranche 1200 đã hết; không boot hoặc retry tiếp trong lượt này.

**Stop condition:** Day 103 addendum giữ `BLOCKED`; không mở Day 104 trước matrix nhất quán 15/15, review video/action, acceptance validator và provenance/cleanup validator đều PASS.
