# Day 122 R73 — Xác minh lại đường boot API 35

**Boot-only c1: PASS. TalkBack Home/Pet: NOT_RUN. Day 122: BLOCKED; Day 123: NOT_STARTED.**

- R72: QEMU tồn tại nhưng không có ADB/console trước deadline. Chỉ có tiêu đề cửa sổ chung; không đủ để khẳng định hồi cứu đó là hộp thoại crash report.
- R73: thêm duy nhất tùy chọn boot `-crash-report-mode never` (từ chối gửi crash report) trên đúng AVD và cổng cũ, giữ renderer/read-only/no-snapshot. ADB online và `boot_completed=1` tại khoảng 31,3 giây. Runner exit 1 vì bộ kiểm tra nhận dạng từ chối phản hồi; giữ kết quả và cleanup PASS của lượt này.
- R73-c1: giữ nguyên cấu hình boot, sửa cách đọc phản hồi, chỉ nhận chính xác hai token `PawMate_API_35 OK` và API 35. Phản hồi thật chứa `PawMate_API_35\r\r\nOK` (byte 13,13,10); replay trên chính dữ liệu này: parser cũ **đỏ**, parser mới **xanh**. Check cũng từ chối sai API, dư tên và đáp ứng KO.
- R73-c1 exit 0: boot/API/AVD/serial xác minh sau **23.270ms** từ host start; native window thật và socket đúng process. Cleanup PASS; AVD config không đổi, không còn serial/cổng 5556/5557; ADB khác (`5554`) vẫn online. Không cài APK, bật TalkBack hay ghi settings trong hai lượt.

| Kiểm tra | Kết quả |
|---|---|
| `Invoke-BootDiagnosisR73C1.ps1 -Mode Check` | Exit 0, counterfactual CRCRLF và ca sai target |
| `Invoke-BootDiagnosisR73C1.ps1 -Mode Run` | Exit 0, native boot + cleanup |
| `node --test` với hybrid-home-preflight, hybrid-home-proof và passive-touch-oracle | 19/19 PASS |
| `Invoke-HybridHomeR74.ps1 -Mode Check` | Exit 0, pin APK/collector/nguồn/gate, budget, AVD config và receipt boot-only; không mở thiết bị. Lần check đầu lỗi cú pháp do thao tác sinh file mở rộng nhầm hậu tố PowerShell; sửa một lần trước khi check lại. |

Hai boot thành công với tùy chọn không gửi báo cáo cho thấy đây là cấu hình kiểm thử dùng được. Không chứng minh được hộp thoại thực tế của R72. Không thay toolchain, AVD config, production source, Supabase hoặc gate gốc (SHA-256 `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`); không yêu cầu rebuild cho thay đổi launcher host.

[First failure R73](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r73-boot-only/result.json>) · [Phản hồi nhận dạng gốc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r73-boot-only-c1/target-reply.json>) · [Boot và cleanup R73-c1](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r73-boot-only-c1/result.json>).

Tiếp theo là R74 cho `TB-HOME-PET` khi người dùng có mặt. Chỉ hướng dẫn thao tác khi app + collector + khung hình đầu đạt `OPERATOR_READY`. **Chưa nghiệm thu TalkBack:** 0/7. Visual 100/113 PASS, 13 FAIL; quyền hệ thống 5/5. P1 Back `D122-VIS-001` vẫn là blocker riêng trong lane TEST-only.
