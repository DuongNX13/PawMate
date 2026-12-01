# Day 122 — Bootstrap safety: bản sửa cục bộ, chưa nghiệm thu Android

Ngày: 22/10/2026. Phạm vi: QA harness; không sửa production, backend, router, flags, navigation, SRS hoặc lockfile. R10 đã đóng; lượt này không mở lại quyền build/boot/native của R10. Day 122 **BLOCKED**, Day 123 **NOT_STARTED**.

## Nguyên nhân và thay đổi

R10 gọi `Get-FileHash` sau `Start-Process`, trong lúc dựng owner receipt. Lỗi lookup làm owner chưa được lưu; coordinator chỉ cleanup khi owner.json tồn tại nên bỏ sót process. Đây là lỗi kiểm thử. Chưa có bằng chứng xác định nguyên nhân sâu hơn khiến cmdlet không resolve trong process R10; không tuyên bố Windows hay emulator đã được sửa.

`DeviceBootstrap.ps1` nay kiểm tra dependency/config và tính SHA-256 bằng .NET **trước spawn**, lưu bootstrap intent, xác minh identity bằng PID/start/parent/executable/command line, ghi owner theo CreateNew rồi đọc lại. Mọi lỗi sau spawn gọi rollback dù owner chưa tồn tại; giữ ErrorRecord gốc và phân biệt cleanup PASS với INCOMPLETE. Caller `DeviceCanary.ps1` dùng helper này. Nhánh RestoreStop trước Setup chỉ được ghi cleanup tài nguyên sở hữu, không giả nhận đã restore settings khi chưa có snapshot.

ADB wrapper dành cho bootstrap có deadline và kiểm tra exit code; stderr với exit 0 không tự bị coi là lỗi. Rollback emulator chỉ nhắm đúng serial/console/process được sở hữu, không kill ADB server hay process khác. **Nhánh rollback emulator và RestoreStop trước Setup mới được kiểm tra cấu trúc, chưa chạy trên Android.**

## Bằng chứng RED/GREEN

Evidence root: `output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-bootstrap/`.

- RED dependency: trích đúng hai statement từ preimage DeviceCanary; ép lỗi lookup sau spawn. `red-corrected.json` exit 1 vì invariant trước-spawn bị vi phạm, không phải lỗi cú pháp; process fixture đã được cleanup.
- RED owner write: `red-owner.json` đầu tiên exit 1 nhưng chưa tới đúng oracle, **không tính là regression proof**. Sau một correction fixture: `red-owner-corrected.json` exit 1 đúng oracle orphan, primary error đúng `CONTROLLED_OWNER_WRITE_FAILURE`, cleanup fixture PASS. Hash fixture được cố định đúng SHA-256 của config tổng hợp để cô lập lỗi ghi owner, không còn phụ thuộc lookup cmdlet trong bài này; statement code cũ không đổi.
- Final GREEN sau correction fixture: `final-c1.json` exit 0, **10/10** ca trong `final-c1-cases/results.json`. Dùng PowerShell process thật do test sở hữu, không phải emulator. Lượt `final.json` trước đó vẫn được giữ.
- Mười ca gồm: dependency/config/executable lỗi trước spawn; owner thành công; lỗi ghi owner; receipt ghi thiếu; exit-code/stderr của wrapper; receipt collision; cleanup lỗi không được che; identity sai không được kill.
- SHA config trong owner được đối chiếu độc lập bằng Node crypto, không chỉ so helper với chính helper.

Giữ nguyên first failures: RED đầu có lỗi chuẩn hóa đường dẫn của fixture nên không tính là RED hoàn chỉnh; GREEN đầu từ chối identity do dấu cách cuối command line và ghi cleanup INCOMPLETE; owner-write RED đầu không đạt precondition/oracle và không lưu được primary error đầy đủ nên không suy diễn nguyên nhân sâu. Mỗi failure class có một correction dựa trên evidence. Các process đầu tự kết thúc sau fixture 45 giây; finalizer chỉ đọc lại trạng thái, không sửa receipt cũ thành PASS. Final cleanup của các fixture cuối được kiểm tra riêng.

## Kiểm tra cuối

- PowerShell AST parse: 3 file PASS; Node syntax PASS.
- Bộ Node hiện có: **108 PASS, 0 fail, 0 skip**. Coverage imported JS: line 88.87%, branch 93.53%, function 77.78%; không phải coverage PowerShell/Android/toàn app. Không tuyên bố toàn bộ quality gate của app PASS.
- Sealed R10 guard: exit 1 đúng `Sealed run is immutable`, không dispatch.
- Backend `npm audit --json --ignore-scripts`: exit 1, **20 moderate, 0 high, 0 critical**; không auto-fix/nâng toolchain.
- LSP TypeScript không được cài; dùng Node syntax/execution. Không cài global để xử lý thông báo LSP. Không claim independent review/CI.
- Không chạy Flutter build/analyze/full regression lần này vì không đổi Flutter/build inputs; kết quả Flutter cũ chỉ là lịch sử.
- Finalizer xác minh 852 protected files, gate gốc, manifests R9/R10 và hai diagnostic trước; freeze/hash artifact, kiểm tra PID/writer. Trạng thái xác nhận nằm ở `verification.json`, `cleanup-validation.json`, `manifest.json` và `publication-validation.json`, không lấy report này thay cho machine proof.

## Ranh giới và bước tiếp theo

Lượt này: **0 build, 0 boot, 0 native entry, 0 model/API evaluation**. Local bootstrap PASS không cộng thêm màn responsive, TalkBack hoặc system case đã nghiệm thu. Không truy cập Supabase.

T003 vẫn active. Thiếu: native frame-ID proof; 113 responsive/8 stress và visual dispositions còn mở; 7 genuine TalkBack; 5 system permission/recovery cases; diagnostic coverage. R8 cleanup INCONCLUSIVE và R9/R10 scoped cleanup giữ lịch sử.

Bước native kế tiếp phải dùng **successor run mới**, pin cả helper bootstrap mới và toàn bộ build inputs, deadline/process ownership/rollback rõ ràng; không sửa hoặc tái dùng R10 đã sealed. Chỉ sau native canary đạt mới triển khai matrix theo contract. Không mở Day 123 trước khi acceptance và cleanup Day 122 cùng PASS. Không claim thời điểm hoàn thành toàn Day từ 10 local test này.

Rule retrospective: lỗi được chặn bằng regression test và receipt trước mutation trong harness; đã có quy tắc ownership/rollback và RED/GREEN tương ứng, không thêm permanent rule/memory trùng lặp.
