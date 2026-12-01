# Day 122 R75 — APK và bộ thu sẵn sàng trước thao tác thật

**Readiness: PASS. TB-HOME-PET: NOT_RUN. Day 122: BLOCKED; Day 123: NOT_STARTED.**

R75 là chế độ Probe của launcher R74, ghi vào thư mục riêng; không gửi input và không khởi động video. R74 -Mode Run chưa được tạo. Hai chế độ dùng cùng boot/setup, APK, app observer và collector đến điểm phân nhánh trước recorder.

- Cài APK QA đã khóa, đọc hash trực tiếp trên thiết bị: `aee116d807280e3389a82c0acdcb880dcb1a73df8288f84bb5d873110b73563e`. Emulator API35/5556; Flutter mount `/pets` ở 360×800, font 2.0; Mochi selected, Bắp chưa selected. Dữ liệu fixture nội bộ, không backend live.
- TalkBack bound, touch exploration bật. Collector PID 4453 READY, đọc đúng nhãn Mochi/Bắp, FINISHED exit 0/cleanup complete; TalkBack vẫn bound sau đó. Focus ban đầu là “Tìm phòng khám”, không tính thay thao tác đưa focus tới Mochi.
- Node chủ động dừng đúng driver sau quan sát đầu tiên; không mô phỏng hai bước còn lại. Readback quyền thông báo TalkBack (grant, user-set, user-fixed), settings và display khớp ban đầu. Cleanup PASS; 5556, cổng và PID phiên không còn; 5554 vẫn online. AVD config và gate gốc không đổi.

**Kiểm chứng:** `Invoke-HybridHomeR74.ps1 -Mode Probe` exit 0; `-Mode Check` exit 0 sau cleanup; guard từ chối Run không operator và Probe có OperatorReady (1,1). Ba suite Home/Pet 19/19 và recorder fixture 2/2; Node/PowerShell syntax OK. Scan log phạm vi R75 không có mẫu fatal/ANR/Unhandled Exception đã dò; không phải chẩn đoán toàn Day 122. Recorder chưa chạy trên thiết bị ở R75.

[Readiness](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r75-readiness/native/passive-readiness.json>) · [Collector](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r75-readiness/native/collector/screen.xml.events.jsonl>) · [Cleanup](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r75-readiness/cleanup.json>).

Khi người dùng có mặt, chạy R74 trực tiếp; chỉ bắt đầu thao tác khi có OPERATOR_READY sau khung hình đầu được giải mã. Gate gốc SHA-256 `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`. Không sửa production, toolchain hay Supabase. Visual 100 PASS/13 FAIL; permissions 5/5; TalkBack 0/7; P1 nút Back chưa xử lý trong TEST-only.
