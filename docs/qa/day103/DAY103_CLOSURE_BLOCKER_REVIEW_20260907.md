# Day103 — bổ sung kiểm thử biên và rà soát blocker

Ngày: 2026-09-07. Verdict: **BLOCKED**, không mở Day104/105.

## Kết quả mới đã thực thi

Evidence mới: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260907-r2/`.

| Hạng mục | Kết quả và giới hạn |
| --- | --- |
| GPS7999ms sau permission30s | PASS bằng fake clock/contract platform; không thay thế GPS native |
| GPS8000ms, kết quả muộn8001ms | PASS; timeout đúng loại, không nhận kết quả muộn |
| Counterfactual | Mutation timeLimit9s làm test fail tại assertion8000ms (exit1); khôi phục8s đúng SHA rồi GREEN |
| Focused Day103 | 28 PASS, exit0 |
| Analyze | Không có issue, exit0 |
| Full test + coverage | 838 PASS +1 conditional backend/logout skip đã có, exit0; không tính skip là PASS |
| AVD gốc | 27/27 file cùng SHA baseline, không có file mới |
| Local runtime cleanup hiện tại | Không có emulator/qemu/scrcpy đang chạy; local.properties khôi phục đúng hash before; P alias do lượt này tạo đã bỏ |

First failure `boundary-green-initial` là lỗi test harness (foundation override và kiểu Future.then), không phải product RED. Đã sửa một correction dựa trên stacktrace. Product counterfactual hợp lệ nằm tại `boundary-red-mutant9`; full source service đã khôi phục SHA `EED3346BAE0239FAB5B509EEFC82DE95E6A82E0322920540682C6DD79147CB5A`. Không build APK từ mutation9s.

## AER08 — bổ sung từ log gốc

Root cũ `lifecycle-20260907-r1`:

- `aer08-confirm/package.txt`: appId10211.
- `aer08-open-real-map/logcat.txt`: tại11:50:01 Android resolver nhận các request UID10211 và trả `doQuery ... return value=-3` nhiều lần.
- `aer08-connectivity-off/001.stdout.log`: `Active default network: none`.
- `aer08-open-real-map/screen.xml` và screenshot: real map fallback/Retry.
- `aer08-confirm`: manual từ trống trả fixture sau Confirm.
- `aer08-recovery-open/screen.png`: tile thật phục hồi và marker; đã review ảnh ở lượt trước.

Kết luận: đã có bằng chứng lỗi phân giải mạng của đúng UID, không chỉ screenshot. Suy luận liên kết request với tile dựa trên QA entrypoint/production map builder và thời điểm mở map. Không có hostname/request ID trong dòng resolver; không claim đây là full HTTP trace. Khi đóng acceptance, reviewer cần chốt mức oracle này hoặc thu network trace bổ sung. Không tạo lại log, không dùng synthetic map-error.

## TalkBack hybrid — bắt buộc còn thiếu

- Automated canary trước không chứng minh focus/action; không thử injection lần nữa.
- Viewer trước đã hết hạn/dừng, không phải bằng chứng người dùng đã thao tác.
- Đã thêm `scripts/qa/day103/Invoke-Day103HybridCapture.ps1`: chỉ capture, không inject/click; ghi video có giới hạn, event JSONL với collector flag giữ service, dumpsys trước/sau và hash. Parser PASS; chưa chạy trên device và chưa claim harness PASS.
- Khi user sẵn sàng: khởi động đúng clone headless/software ở serial5556, xác minh QA APK hash/TalkBack bound, mở canary; dùng helper capture45s cho swipe/double-tap/counter. Chỉ sau canary mới chạy6 journeys font scale2.0.
- Không mở viewer/recording rồi để chờ vô thời hạn. Cần user tham gia thật; câu “tiếp tục” không phải oracle của thao tác.

## Còn phải đóng trước PASS

### Lượt tiếp tục sau14:24

- Khởi động lại đúng clone headless/software, owner7200 serial5556; không sửa AVD gốc.
- AER04 chạy sạch sau IME guard: reset → Deny system → manual hai ô trống → hideIME → Apply → Confirm, kết quả10.776900/106.700900. Evidence closure-r2/aer04-confirm. Phần functional fallback đã có proof sạch; live-region vẫn chưa đủ.
- Collector `app_process ... Day103AccessibilityDump` exit137, stderr `Killed`, chưa tạo `/sdcard/d103-aer04-live.xml`. First failure tại aer04-live-region; log đầy đủ tại collector137-diagnostic. Không thấy root cause chắc chắn trong log thời điểm14:29:08; không gọi lại collector để lấy xanh, không coi XML thường là live-region proof.
- Hybrid helper chưa thể nghiệm thu khi collector chưa chạy được. Cần điều tra tiến trình bị kill ở environment; không tự sửa production hoặc đổi tool vô hạn. Không có user gesture video mới.
- Cleanup lượt này: TalkBack service đã bỏ, accessibility0, touch0, font1.0; locationON; capture settings/dumpsys rồi gửi `emu kill` đúng serial5556. Không có mutation production mới; Day104/105 vẫn NOT_STARTED.

1. Canary hybrid và TB01–06, có video/focus/label/state/action thực tế.
2. AER04 clean final run sau IME guard; live-region trên tree đủ fidelity.
3. Rà soát cuối từng case/subcase, dấu thời gian/process, screenshot và build/source provenance; chốt oracle AER08 ở trên.
4. Kiểm tra collector/hybrid helper thật; không lấy parser PASS thay runtime proof.
5. Final diagnostics, PII/secret scan và acceptance manifest. Manifest thiếu case phải fail-closed.
6. Sau lượt device cuối: restore settings rồi cleanup; việc hiện tại không có process không chứng minh đã restore trạng thái clone trước khi nó dừng. Original AVD27files unchanged là chứng cứ độc lập.

Không sửa gate Day103 gốc, backend/router/flags/navigation. Production không có delta vĩnh viễn mới ở lượt này. Image/UI redesign ngoài scope.
