# Day122 R13 — Auth capture/IME đã qua targeted native retest

## Kết quả xác nhận

R13 hoàn tất một lượt Auth trên API35 tại 360×800/font 1: **5/5 checkpoint ACKed, driver/coordinator/finalizer exit 0**. Không tái diễn mismatch IME của R12 trong lượt này. Đây là PASS của **native render/capture transport với thao tác widget và dữ liệu QA**, không phải PASS visual toàn flow, TalkBack hoặc backend thật.

- Build QA mới thành công; 45 asset bắt buộc được xác minh. APK SHA-256 `5b7b75685a140322fd54f700430384f9b4a481d8a51a04e0bea58c4831302553`, 173798257 bytes; installed hash khớp.
- Local RED controlled mutation trả hành vi đọc một lần: 1 PASS/5 FAIL, exit 1. GREEN 6/6; focused Flutter 43/43; Node 119/119, không skip; analyze ba QA files sạch. Không dùng RED như product failure hoặc local green như native proof.
- Capture helper chờ native view metrics không đổi 200ms trong deadline monotonic 3s. Auth yêu cầu IME ẩn; các journey khác không bị ép ẩn keyboard. Request/route/frame identity giữ nguyên.
- Host đọc Android metrics trước và sau PNG; cả hai phải khớp packet. Hai endpoint phù hợp không chứng minh metrics bất biến liên tục, và không thay visual review.
- Node coverage các module được import: 89.16% line, 93.85% branch, 78.46% function; module capture-bracket đạt 100%. Không phải coverage toàn app, không claim mọi quality gate toàn repo PASS.

## Năm trạng thái thực tế

1. Onboarding trống.
2. Validation thiếu tên thú cưng.
3. Register trống, CTA disabled.
4. Register hợp lệ, CTA enabled.
5. Lỗi QA đăng ký, giữ dữ liệu form và retry CTA.

Đã xem cả năm PNG. Tự kiểm giữ các giới hạn: CTA onboarding ở checkpoint đầu chỉ hiện một phần, footer Register trống nằm ngoài phần nhìn đầy đủ, Back Register nằm sát/đè vùng status bar trong ảnh. Đây là observation cần triage với scroll/safe-area, **không bị bỏ qua để ghi visual PASS**. Các ảnh sau cho thấy nội dung đã cuộn; endpoint không tự chứng minh toàn bộ control offscreen. Preview công cụ resize 1080×2400 xuống 922×2048; raw PNG được giữ nguyên. Không independent review.

## Diagnostics, cleanup và bảo toàn

Native chạy 06:08:31–06:09:10Z; restore/readback hoàn tất 06:09:14Z. Font scale, accessibility, location và display được so với snapshot; serial/PID/ports sở hữu đã vắng mặt; AVD config giữ nguyên, shared ADB không dừng. Source 852 protected paths, gate gốc và R11/R12 sealed artifacts không đổi.

Bounded log scan không gặp FATAL/ANR/Flutter/platform exception patterns. Vẫn giữ các warning Zygote/DNS connection refused và driver request_data chậm; không claim zero warning hoặc coverage diagnostics toàn Day. Logcat exit 1 là kết thúc process sở hữu có chủ đích, receipt ownership/finalization riêng.

Envelope 06:00–06:40Z: tối đa 1 build/1 boot/1 Auth entry/0 native correction/0 model calls; dùng đúng giới hạn, không dispatch năm journey khác. R12 first failure, R11 Home–Pet 3/3 và R8 cleanup INCONCLUSIVE giữ nguyên.

## Evidence và quyết định

Root: `output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r13/`.

- `acceptance-validation.json`: `PASS_AUTH_RENDER_TRANSPORT_ONLY`, fullDay122Acceptance false, responsive/TalkBack/system acceptance delta 0.
- `cleanup-provenance-validation.json`: `PASS_R13_PROVENANCE_AND_CLEANUP_ONLY`.
- `visual-self-check.json`: observations/limits, không independent review.
- `manifest.json`: 119 artifacts; 28683 bytes; SHA-256 `faf1eb5513d9358e0dab440aee00b3f8f212c4b69cccdd86df4c837ab4815054`.
- `publication-validation.json`: scoped publication only.

**Day122 BLOCKED, T003 active; Day123 NOT_STARTED.** Còn năm native-render journeys chưa chạy trong batch R12/R13; 113 responsive (đã bao gồm 8 stress), 7 TalkBack thật, 5 system supplementals và visual/diagnostic gaps gốc chưa đủ proof. Không thể dùng 5 checkpoint này để đóng 120 ID.

Next: dùng APK R13 đúng input hash cho batch còn lại (Vet, Health, Rescue, Adoption, Chat) trong successor contract riêng; giữ Chat keyboard stable thực tế. Triage observation Back/status bar bằng geometry/scroll evidence trước khi xác định product defect; không sửa production trong lane TEST. Sau đó hoàn thiện native TalkBack/system proofs theo contract gốc, không quay lại sửa parser hoặc build lại nếu inputs không đổi.

## Quality và retrospective

Đã đối chiếu Code Review Checklist/Quality Gates theo scope QA: focused tests, counterfactual, syntax/parse, analyze, offline build/packaging, coverage module và preservation/cleanup. Chưa chạy full-app regression, current dependency vulnerability audit, complexity/CI hoặc independent visual/accessibility review; không claim merge-ready hay full quality PASS. Không dependency/lockfile/toolchain change; không chạy audit backend không liên quan trong envelope này. Biome/TypeScript LSP chưa cài; tool báo lỗi diagnostic sau khi ghi file, readback xác nhận file tồn tại; không cài toolchain hoặc lặp ghi đè. Credential scan giới hạn mẫu, không upload raw evidence và không claim full PII scan. Quy tắc first-failure/evidence-domain/bounded scope hiện có đã bao phủ bài học; không thêm rule/memory.
