# Day 122 R72 — Emulator dừng trước khi kết nối ADB

**TB-HOME-PET: NOT_RUN. Day 122: BLOCKED. Day 123: NOT_STARTED.**

Người dùng đã sẵn sàng. R72 không phát được `OPERATOR_READY`, không cài APK, không bật TalkBack, không khởi động collector/recorder và không thu cử chỉ. Không quy lỗi cho người dùng, TalkBack hoặc app từ lượt này.

| Kiểm tra | Kết quả |
|---|---|
| Host | Windows PowerShell 5.1 `Invoke-HybridHomeR72.ps1 -Mode Check` exit 0 sau một sửa cách chọn Node trong PATH (lần đầu trả cả danh sách ba executable). APK, collector, 1.341 build input pins và gate gốc khớp. Tách tiền kiểm khỏi deadline thiết bị. |
| Admission | Run mới, một boot, deadline tuyệt đối `09:07:07.6314271Z`. Dư 719.967ms so với 610.000ms bắt buộc trước boot. Không lặp lỗi thiếu ngân sách R71. |
| Android | Emulator parent và QEMU child hợp lệ; stdout chỉ đến dòng tìm system image, stderr 0 byte. Không có listener 5556/5557, không có serial 5556 trong ADB, không đạt boot deadline 120s. Một cửa sổ tiêu đề chung “Android Emulator” được thấy trong metadata tiến trình; nội dung không được thu. Không có Windows Application Error/WER/Hang khớp tiến trình trong khoảng đã dò. Chưa xác định được hộp thoại hay nguyên nhân QEMU cụ thể. |
| Cleanup | Lượt đầu tự từ chối gửi lệnh kill vì console không xuất hiện. Recovery kiểm tra owner receipt, đường dẫn, quan hệ parent/child, start time và cổng, rồi chỉ đóng handles thuộc R72. AVD config hash không đổi; 5556/5557 vắng; 5554 vẫn online. Không có snapshot setup, app install hoặc setting write để restore. |

**Kiểm chứng:** `node --test scripts/qa/day122-closure/hybrid-home-preflight.test.mjs scripts/qa/day122-closure/hybrid-home-proof.test.mjs scripts/qa/day122-closure/passive-touch-oracle.test.mjs` **19/19 PASS**; runner thiết bị exit **1**; `Recover-HybridHomeR72Boot.ps1` exit **0** (chỉ cleanup). Gate gốc SHA-256 `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`. Không rebuild, sửa production, gọi Supabase hoặc đổi gate.

Bằng chứng: [admission](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r72-hybrid-home/boot-admission.json>) · [kết quả gốc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r72-hybrid-home/runner-result.json>) · [rollback đã kiểm chứng](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r72-hybrid-home/pre-adb-rollback.json>).

**Tiếp theo:** không replay R72 hoặc mở lại input injection R25/R26. Việc kế tiếp là kiểm tra riêng đường boot của đúng AVD, thu dấu hiệu startup/cửa sổ chặn trước khi dọn nếu lại kẹt. Chỉ điều phối thao tác thật khi APK, TalkBack, collector và khung hình đầu đã xác minh. Lượt này không thay đổi tổng: 100/113 visual PASS, 13 FAIL; permission 5/5; TalkBack 0/7; lỗi Back P1 `D122-VIS-001` ở Đăng ký/Viết đánh giá vẫn là blocker riêng. Lane TEST-only chưa sửa lỗi production.
