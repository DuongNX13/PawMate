# Day 122 R76 — Đồng bộ thời gian thao tác, chưa có bằng chứng TalkBack

**Harness local: PASS. TB-HOME-PET: chưa nghiệm thu. Cleanup: PASS. Day 122: BLOCKED. Day 123: NOT_STARTED.**

## Phát hiện và thay đổi

- R74 chờ 45 giây cho focus đầu, sau đó còn ba cửa sổ 30 giây; collector chỉ quan sát 115 giây kể cả phần chuẩn bị. Tổng thời gian cũ không được ràng buộc với tuổi thọ của bộ ghi và app observer.
- R76 là launcher QA mới với thư mục bằng chứng riêng. Chỉ phát mốc `OPERATOR_READY` khi collector và recorder đang hoạt động, có khung hình đã giải mã, và đủ **75 giây chung** cộng thời gian hoàn tất. Giữ deadline monotonic ở host; so focus với uptime từ XML của collector trên Android. ACK từng điểm đòi XML mới và event focus đúng run, PID, package và window. Không thêm input giả hoặc sửa APK/production.
- Counterfactual `D122_COUNTERFACTUAL_LEGACY_FIRST_CUTOFF=1 node --test scripts/qa/day122-closure/hybrid-home-operator-window.test.mjs`: exit 1, focus ở giây 46 bị từ chối. Bản mới: 22/22 test focus, timing, pin và preflight PASS; coverage của module timing 100% line/branch/function. Launcher PowerShell parse và `Invoke-HybridHomeR76.ps1 -Mode Check` exit 0, không boot. `-Mode Run -OperatorReady` mới là lần chạy thiết bị và trả exit 1.

## Bằng chứng trên emulator

- [Biên nhận thời gian](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r76-hybrid-home/native/operator-window.json>) ghi đủ 75.000 ms; [kết quả timeout](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r76-hybrid-home/native/operator-timeout.json>) ở **Mochi**, không có checkpoint nào. [Log collector](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r76-hybrid-home/native/collector-failure/screen.xml.events.jsonl>) có 7 event, tất cả là `TYPE_WINDOW_CONTENT_CHANGED` của SystemUI; collector kết thúc sạch. Snapshot cuối vẫn ở Home, focus “Tìm phòng khám”.
- Video giải mã 1.368 frame. [Năm frame đối chiếu](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/r76-video-check-frames.png>) cho thấy frame cuối đã sang Hồ sơ, không còn viền focus quan sát được. Trong đoạn cuối, runner thu hồi TalkBack trong khi recorder còn ghi. Không có mốc sự kiện để quy thao tác chuyển màn vào cửa sổ nghiệm thu hoặc để xác định chế độ input; không dùng frame cuối làm bằng chứng TalkBack. Ghi nhận riêng rủi ro video chứa phần hoàn nguyên sau hành trình.
- [Cleanup](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r76-hybrid-home/cleanup.json>): đọc lại settings thành công; serial, PID và cổng thuộc run đã dừng; AVD config và ADB dùng chung được giữ. Gate gốc SHA-256 không đổi: `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`.

## Ranh giới tiếp theo

Không chạy lặp R76, không tự nhận đã tìm ra lý do thiếu mọi input event. Một phiên thao tác tiếp theo phải có cách xác nhận người thao tác đang nhìn đúng cửa sổ và nhận được mốc bắt đầu, có checkpoint focus đầu quan sát được, và tách rõ phần ghi sau khi đóng nghiệm thu. Song song, cold-launch APK production bất biến là kiểm chứng độc lập; artifact đang ở Day 122 là QA instrumentation và không thay thế được. P1 `D122-VIS-001` vẫn ngoài quyền sửa production của lane test hiện tại.
