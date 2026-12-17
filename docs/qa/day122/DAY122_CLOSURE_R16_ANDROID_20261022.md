# Day122 R16 — Health 2/6; lỗi đồng bộ capture khi bàn phím đang mở

## Kết luận

**Day122 vẫn BLOCKED; Day123 NOT_STARTED.** R16 đã chạy thật trên Android API35: Health nhận ACK đúng cho `health-timeline` và `reminder-calendar`, sau đó dừng ở `reminder-editor-empty`. Không retry hoặc chạy các journey sau sau first-failure. Không sửa production, không build APK mới.

| Journey | ACKed/expected | Kết quả |
|---|---:|---|
| Health | 2/6 | TEST_DEFECT: metadata Flutter và Android IME không cùng trạng thái |
| Notifications | 0/6 | NOT_RUN |
| Rescue | 0/7 | NOT_RUN |
| Adoption–Chat | 0/7 | NOT_RUN |

Tiền tố `TB-` của catalog không chứng minh TalkBack. Đây là Flutter widget actions + QA auth/backend/map fixtures, không phải TalkBack thật, permission/GPS thật hoặc live backend. Delta nghiệm thu 113 responsive/7 genuine TalkBack/5 system supplementals vẫn bằng 0.

## Thực thi

- Envelope: 22/10/2026, 08:05–08:35Z (15:05–15:35 +07), 30 phút gồm chuẩn bị và cleanup. 0 build, 1 boot, tối đa 4 journey, 0 native correction, 0 model/API calls; 10 phút cuối dành cleanup/bàn giao. Không mở lại R15 hay gia hạn lượt chuẩn bị đã hết.
- Preflight: 133 Node tests PASS, 0 skip; coverage imported modules 90.05% line / 93.78% branch / 76.81% function; không phải whole-app coverage. PowerShell parse 4 file PASS, Node syntax PASS. TypeScript/Biome LSP unavailable; không cài mới.
- Reuse APK R13: SHA256 `5b7b75685a140322fd54f700430384f9b4a481d8a51a04e0bea58c4831302553`, 173798257 bytes. APK/build-input/installed hash đã kiểm chứng. Không sửa QA Dart hiện hành hoặc build inputs.
- Health: 08:08:36.847–08:09:46.033Z. Driver exit 1; coordinator exit 1. Finalizer exit 0 chỉ xác minh partial/provenance, không biến execution thành PASS.
- Cleanup: restore/readback system settings và display, owned process/serial/ports absent, AVD config unchanged **PASS 08:09:50.689Z**. Shared ADB giữ nguyên; không kill process không thuộc lượt test.

## Nguyên nhân đã xác định và giới hạn

Checkpoint thứ 3 có Flutter `view_insets.bottom=0`, `padding.bottom=72`; Android trước/sau PNG có `view_insets.bottom=909`, `padding.bottom=0`. PNG thực sự có bàn phím; nút lưu không đọc đủ ở instant này. Host guard so sánh chính xác đã từ chối đúng, ảnh này không được tính accepted.

Recipe Health gọi `tester.enterText(title, '')` để tạo trạng thái tiêu đề trống, yêu cầu nhập liệu/bàn phím trước khi capture. Helper `awaitClosureCaptureMetrics` ở chế độ `stable` chấp nhận bất kỳ metrics nào không đổi 200 ms, kể cả zero inset trong khi show request chưa hoàn tất. **Ổn định tạm thời không đồng nghĩa đã đạt trạng thái IME được yêu cầu.** Lỗi hợp đồng đồng bộ này được chứng minh thêm bằng controlled local fixture. Độ trễ Android chính xác chưa được đo; không gọi đây là product layout defect hoặc tăng arbitrary sleep/timeout để lấy xanh.

Observer được pin trong R16 và lưu 626 command records, không có `ETIMEDOUT`. Đây là bằng chứng observer được thực thi và lỗi R15 không tái diễn trong đoạn R16 này, **không phải bằng chứng timeout ADB đã được chữa**. Các lỗi `cat pending.json: No such file` giữa ACK là điều kiện wait đã được khóa trong pending-reader; raw failures vẫn được giữ.

Bounded fatal/ANR/Flutter/platform scan không có match trong interval đã thu. Cảnh báo Zygote/DNS và driver vẫn giữ nguyên; logcat exit1 do owned termination được tách khỏi execution verdict. Không claim zero-error toàn Day.

## Candidate local, không tích hợp vào APK

Root riêng: `output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-requested-ime/`.

- Candidate là bản sao helper, bổ sung `keyboardRequested` để stable mode phải thấy actual bottom inset >0 khi recipe đã yêu cầu keyboard. Không sửa inset, không tự hide keyboard, không đổi deadline3000ms hoặc stable200ms. Hidden mode của Auth vẫn yêu cầu zero.
- Controlled mutation bỏ điều kiện requested-visible để tái hiện hành vi helper R13: **RED 5 PASS / 2 FAIL, Dart exit255**. Regression chính bắt đúng `Pending keyboard incorrectly accepted at 200 ms`; test deadline cũng từ chối false-ready.
- Candidate **GREEN 7/7, exit0**: delayed show, never-show timeout, preserve visible metrics, stable hidden khi không request, Auth hidden, animation stability reset, invalid negative inset.
- `dart analyze` candidate + tests exit0, no issues. Không cài package hoặc sửa lockfile; không claim coverage toàn Flutter.
- `candidate_integrated:false`, `native_retest:NOT_RUN`. Caller native chưa truyền intent; không được gọi candidate là APK đã fix hoặc native PASS.
- Manifest local 13 artifacts, 3300 bytes, SHA256 `a24840fbbf376f8be34ea16fd3854c63ad1f5c11e5891e3bfdb3eb5cf220da79`.

## Evidence và bảo toàn

- R16 root: `output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r16/`.
- Manifest 76 artifacts, 19151 bytes, SHA256 `f66aeb31648a1d449a539c92bb0384e93ac9c94b55b6f6cddaa9d95a33a005d3`.
- `acceptance-validation.json`: PARTIAL_OR_FAILED_RENDER_TRANSPORT.
- `cleanup-provenance-validation.json`: PASS_R16_PROVENANCE_AND_CLEANUP_ONLY.
- `failure-triage.json` giữ mismatch, command-observer scope và first-failure PNG. Đã xem cả 3 PNG gốc1080×2400 (tool preview922×2048): hai ACKed, một rejected; không independent visual review, full scroll hoặc font2 acceptance.
- 852 protected paths, gate gốc, original AVD config và historical evidence không đổi. Preimage native host/DeviceCanary giữ trong rollback R16; không đụng Supabase, backend, router, feature flags, navigation, SRS hoặc lockfile.
- R15 Vet7/7, R13 Auth5/5 và R11 Home–Pet3/3 là native-render transport đã có; không lặp lại khi inputs không đổi. R8 cleanup INCONCLUSIVE và các first failures không bị viết lại.

## Bước tiếp theo chính xác

Không dùng lại R13 APK để hy vọng qua lỗi capture đã biết này. Trong successor có build allowance: tích hợp candidate vào QA helper; truyền **intent dựa trên action/stage đã yêu cầu IME**, không dựa vào zero inset hiện tại. Không dùng `tester.testTextInput.isVisible` làm oracle native: IntegrationTestWidgetsFlutterBinding trong SDK hiện tại `registerTestTextInput=false`.

Chạy RED/GREEN/focused QA tests + analyze, pin nguồn, build đúng một QA APK mới, xác minh packaging/hash, rồi chỉ retest Health để chứng minh requested-visible checkpoint với Android before/after match. Không lặp lại Auth/Vet/Home để tiêu ngân sách. Chỉ sau Health đủ6/6 mới chạy Notifications, Rescue, Adoption–Chat. Nếu cần sửa production hoặc cùng failure sau correction: dừng đúng ranh giới, không giảm oracle.

Sau đó vẫn phải hoàn tất các acceptance gaps riêng: 113 responsive including8stress, 7 genuine TalkBack, 5 supplemental system cases, visual findings và required diagnostics intervals. R16 không đóng toàn Day122.

Quality limits: không chạy fullFlutter/backend regression, CI/complexity hoặc build mới trong zero-build envelope. Dependency audit R15 có20moderate/0high/0critical; chỉ reuse khi hash package/lock khớp, không gọi fresh audit. Rule retrospective: điều kiện sẵn sàng phải bao gồm trạng thái được yêu cầu, không chỉ stable samples; lesson được giữ bằng candidate regression, không thêm permanent rule/memory trùng first-failure/evidence/budget.
