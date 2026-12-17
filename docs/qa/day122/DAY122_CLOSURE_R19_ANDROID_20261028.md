# Day122 R19 — Chat đi qua ACK2, sửa QA requested-IME capture

**Day122 vẫn BLOCKED; T003 active; Day123 NOT_STARTED.** R19 là bằng chứng Android render có giới hạn, không phải TalkBack thật hoặc nghiệm thu toàn Day.

## Kết quả Android đã xác minh

- Envelope 28/10/2026 **05:53:18–06:23:18Z**, tương ứng 12:53:18–13:23:18 +07; 30 phút tổng gồm chuẩn bị, 10 phút cuối dành cleanup. Thực tế **0 build, 1 boot, 1 native entry, 0 native correction, 0 model/API**.
- Preflight Node **140 PASS, 0 fail, 0 skip**, syntax Node/PowerShell exit 0. APK R17 được kiểm tra hash và installed hash trước chạy: `067dfa30aef1d113d95d255febe91fa037303eee59d46179c6209e28ed486610`, 173798921 bytes.
- Read-only API35/software emulator-5556, boot mất 31.429 giây. Runtime **05:56:27.267Z–05:57:43.263Z**, coordinator exit 1.
- Adoption–Chat **3/7 checkpoint đã ACK**: adoption-profile, my-adoption-requests, shelter-chat. ACK2 thành công trong lượt này; không suy diễn rằng nguyên nhân ETIMEDOUT lịch sử R17 đã được sửa triệt để.
- PNG thứ tư `chat-quick-reply-draft` được giữ nguyên nhưng **không được chấp nhận/không ACK**: `view_insets.bottom` đổi **0 → 909 px**, `padding.bottom` đổi 72 → 0 giữa hai lần đọc Android bao quanh capture. `validateCaptureBracket` dừng đúng với `Android metrics changed across PNG capture`.
- Không retry native. Tám bước kết thúc driver/logcat/writer/lock đều PASS. Cleanup restore/readback **PASS 05:57:46.7977157Z**: settings khớp snapshot, config AVD nguyên, owned PID/serial/ports đã hết, shared ADB được giữ.
- Scan pattern fatal/ANR/Flutter/platform exception trong các log R19 không có match; vẫn giữ cảnh báo driver `request_data ... taking a long time`. Đây không phải diagnostics coverage toàn Day.
- **852 protected refs, original gate, AVD và historical pins khớp** trước publication. Không sửa production Flutter, UI, backend, router, flags, API, lockfile hoặc Supabase.

## Nguyên nhân và sửa hẹp sau khi khóa R19

Code production Chat gọi `requestFocus()` khi chọn quick reply và sau gửi thành công. Recipe QA capture ba trạng thái tương ứng, nhưng `closureKeyboardRequested` chỉ khai báo hai stage Health. Vì vậy helper có thể chấp nhận 200 ms inset ổn định bằng 0 trước khi IME Android xuất hiện. Đây là lỗi khai báo readiness của QA capture, không phải bằng chứng lỗi layout sản phẩm.

R19 đã sealed **trước khi sửa QA input**. Sau đó chỉ sửa `mobile/integration_test/day122_closure_capture_sync.dart` và regression test: khai báo keyboard-requested cho `chat-quick-reply-draft`, `chat-quick-reply-sent`, `chat-composed-message-sent`. Không tăng deadline, không fake inset, không nới kiểm tra bracket và không dismiss bàn phím để làm xanh.

| Kiểm chứng local | Kết quả |
|---|---|
| Test mới trên helper pre-fix thật | **RED exit 1, 10 PASS / 1 FAIL**, fail đúng Chat pending keyboard |
| Cùng test sau sửa | **GREEN exit 0, 11 PASS** |
| Focused recipe/journey/stage/capture tests | **48 PASS, exit 0** |
| Analyze helper, native entry, regression test | **No issues found, exit 0** |

Validator xác minh RED dùng hash helper pre-fix và cùng hash regression test với GREEN; GREEN/focused/analyze liên kết input cuối. Bằng chứng này **chỉ local**, chưa chứng minh bản sửa trên Android. Không phát sinh build/native thứ hai.

Lỗi wrapper local đầu tiên được giữ trong baseline: CLI `baseline` va nhánh CLI của module import `reconcile.mjs`, exit 1 trước tạo root diagnostic; correction duy nhất đổi mode thành `init`. Không thay driver/framework. TypeScript LSP không cài; không coi đó là syntax/test thất bại hoặc tự cài toolchain.

## Visual self-check và giới hạn

Đã mở riêng ba PNG hợp lệ; không có independent review. Request list hiển thị title/status/actions trong card. Adoption profile có CTA sticky và lower content cần chứng minh scroll. Chat composer hiện khi chưa có keyboard; quick-reply cuối vượt mép phải trong row ngang, cần kiểm tra scroll/reachability thay vì kết luận từ một ảnh. PNG stage bốn bị loại, không được dùng làm visual PASS.

## Bước tiếp theo chính xác

1. **Không tái sử dụng APK R17 để xác nhận QA source mới.** QA helper đã đổi; cần successor với source/build fingerprint mới và build QA APK mới, không sửa production.
2. Chạy Adoption–Chat một lượt trên APK cuối: chờ IME thật tại cả ba stage input, kiểm tra metrics/raster/PNG/ACK từng stage. Không chạy lại Health/Notifications/Rescue nếu source và proof bindings không bị thay đổi theo contract; đánh giá binding trước khi reuse.
3. Chỉ khi Chat đủ 7/7 mới đóng hạng mục render này. Sau đó còn phải hoàn tất **113 responsive rows, 7 genuine TalkBack journeys, 5 system supplements**, visual/full-scroll và diagnostics theo contract; không đổi denominator và không tự mở Day123.
4. R19, R18 và lịch sử đã sealed; không chạy lại closer hoặc sửa raw evidence. Historical R8 cleanup INCONCLUSIVE vẫn giữ nguyên.

## Artifacts đã khóa

- [R19 acceptance](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19/acceptance-validation.json>) — PARTIAL_OR_FAILED_RENDER_TRANSPORT, 3/7.
- [R19 cleanup/provenance](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19/cleanup-provenance-validation.json>) — PASS riêng phạm vi cleanup.
- [R19 first-failure triage](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19/first-failure-triage.json>).
- [R19 manifest](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19/manifest.json>) — 82 artifacts, 21034 bytes, SHA `19893906275cff80fc5a2ee59df859b4ddd73d3dbcba262bffb098433fbeae7b`.
- [Local regression validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261028-chat-requested-ime/validation.json>).
- [Local diagnostic manifest](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261028-chat-requested-ime/manifest.json>) — 16 artifacts, 3887 bytes, SHA `31f45e90ff8a790948e5374779a66bbd4220a1550c912ef9ba1b2f67245a14df`.

Không chạy backend, dependency audit hoặc full app build trong lượt 0-build vì không thay product/dependencies. Không claim release, TalkBack hay system acceptance. Retrospective: tiếp tục áp dụng rule nguồn bằng chứng, deadline và counterfactual hiện có; không thêm rule hoặc memory vĩnh viễn.
