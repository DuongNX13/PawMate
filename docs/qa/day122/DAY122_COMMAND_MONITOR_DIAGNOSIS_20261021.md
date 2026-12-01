# Day122 — Sửa coordinator chờ EOF không giới hạn

**Kết quả: PASS_LOCAL_MONITOR_ONLY; Day122 vẫn BLOCKED, Day123 NOT_STARTED.**

## Đã chứng minh và đã sửa

Hàm `Run` cũ gọi `WaitForExit()` rồi chờ `ReadToEndAsync().GetResult()` không có
deadline. Fixture PowerShell có process con sống thêm 4 giây tái hiện được:
root đã exit 0 nhưng coordinator chỉ trả về sau **4.368 giây**, khi pipe đóng.
Đây là RED thực thi đúng hàm cũ lấy từ preimage, không phải mô phỏng lại hàm.

Fixture dùng `Start-Process` và redirect output của child ra file vẫn để pipe
coordinator chưa kết thúc. Hiện tượng này gần cấu trúc DeviceCanary hơn fixture
Node ban đầu. Tuy nhiên, chưa truy được handle owner trong lượt R9 đã kết thúc;
**không khẳng định fixture chứng minh nguyên nhân duy nhất của R9**.

Thay đổi QA-only:

- `CommandMonitor.ps1`: deadline riêng cho process và drain stdout/stderr;
  lưu exit code thật, phân biệt COMMAND_FAILED / PROCESS_DEADLINE /
  PIPE_DRAIN_DEADLINE / MONITOR_FAILED. Exit 0 nhưng capture lỗi không được PASS.
- Capture dùng callback CLR, khóa writer trước khi flush/đóng file. Process con
  giữ pipe không giữ được artifact writer mở vô hạn. Khi deadline, các dòng đã
  nhận được giữ lại; capture thiếu/đuôi chưa xuống dòng không được coi đầy đủ.
- Quá deadline process: xác minh PID + creation time + executable + command line
  trước khi dừng đúng root do helper tạo; không kill tree/ADB/emulator khác.
- `Invoke-R9Canary.ps1` dùng helper và từ chối ngay khi manifest R9 đã sealed,
  trước mọi dispatch. Đây không phải cấp lại budget R9 hay một native run mới.

## Verification cuối trên source hiện hành

| Trường hợp | Kết quả đúng | Thời gian |
|---|---|---:|
| Process exit 0, stdout và stderr đầy đủ | PASS, exit 0 | 191 ms |
| Process exit 7 | COMMAND_FAILED, exit 7 | 118 ms |
| Child giữ stdout của parent | PIPE_DRAIN_DEADLINE, root exit 0 | 677 ms |
| Child redirect output ra file nhưng pipe còn mở | PIPE_DRAIN_DEADLINE, root exit 0 | 714 ms |
| Root quá deadline 500 ms | PROCESS_DEADLINE, đúng owned root đã dừng | 800 ms |

Năm ca đều đạt **oracle của bài kiểm tra**; hai ca PIPE_DRAIN_DEADLINE không có
nghĩa lệnh được nghiệm thu PASS. Partial logs được flush, callback không còn ghi
artifact. Các fixture child đã tự kết thúc và được kiểm tra vắng mặt.

- Existing-prefix test: từ chối ghi đè trước khi tạo process mới.
- R9 sealed guard: exit 1 đúng thông báo, không dispatch probe/build/Android.
- Parse bốn PowerShell files: PASS; CLR capture được compile/load trong test.
- **108 Node tests PASS, 0 skip**. Coverage của JS được import: 88.87% line,
  93.53% branch, 77.78% function; **không đo coverage PowerShell/CLR/full app**.
- Dependency audit backend: exit 1 vì **20 moderate**, 0 high/critical. Không sửa
  package hoặc lockfile, không tự nâng dependency. Đây không phải security PASS
  toàn sản phẩm và chưa xác định các moderate là mới hay có sẵn.
- Không chạy Flutter build/analyze/tests hoặc Android mới trong delta này;
  source Flutter không đổi. Kết quả 37 Flutter PASS ở delta trước được giữ đúng
  phạm vi lịch sử, không ghi thành kiểm thử mới.
- LSP TypeScript không cài sẵn; dùng Node syntax/tests thay cho kiểm tra JS hẹp,
  không cài global tool. Không claim independent review hoặc CI đã chạy.

## First failures và correction budget

1. Fixture Node ban đầu không tái hiện lỗi; exit 1 từ “Regression did not
   reproduce” **không được tính RED**. Child đã vắng mặt; không có proof natural
   completion. Một correction chuyển sang fixture PowerShell, giữ nguyên old Run.
2. Capture thử đầu dùng CopyToAsync trả deadline nhưng task writer chưa kết thúc;
   `capture_flushed=false`. Lượt này FAIL và giữ nguyên toàn bộ receipt/log.
   Một correction sang CLR callback, sau đó GREEN exit 0 và lượt final exit 0.
3. Quality wrapper ban đầu dùng nhầm cùng tên stdout cho hai channel nên EEXIST
   sau syntax check; giữ `syntax.stdout.log`. Một correction tách tên channel,
   không ghi đè evidence và không tạo device attempt.

## Phạm vi, rollback và phần còn lại

Evidence root mới:
[Command-monitor evidence](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-command-monitor>).
Preimage của coordinator ở `rollback/Invoke-R9Canary.ps1`; các file mới là
test-only helper, fixtures, runner và finalizer. Không sửa historical evidence.
Nếu rollback source coordinator, không được chạy lại R9; manifest sealed vẫn là
ranh giới bắt buộc. Không delete history để làm sạch báo cáo.

Delta có **0 APK build, 0 emulator boot, 0 native entry, 0 model/image call**;
chỉ có process fixtures cục bộ và dependency audit. Không đụng Supabase/cloud,
production Flutter, nav/icon, router/flags, API hoặc SRS.

Native frame-ID proof, 113 responsive, 7 TalkBack thật, 5 system-permission bổ
sung, stress/visual triage và diagnostics vẫn chưa đủ. R9 hard budget đã hết;
không tự tạo R10 hoặc dùng kết quả local để đóng gate. R9 cleanup PASS và R8
cleanup INCONCLUSIVE giữ nguyên. Bước tiếp theo chỉ được native execution khi
có envelope hợp lệ; ưu tiên canary frame-ID nhỏ trước khi chạy matrix lớn.

Rule retrospective: không thêm permanent rule/memory. Đã có quy tắc bounded
wait, exact process ownership, counterfactual và first-failure; đưa yêu cầu vào
helper/test thay vì thêm hướng dẫn trùng lặp.
