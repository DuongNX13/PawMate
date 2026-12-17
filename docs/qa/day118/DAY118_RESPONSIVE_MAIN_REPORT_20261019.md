# Day 118 — Full Responsive cho 17 main-screen families

Ngày 19/10/2026. Kết luận: **PASS trong phạm vi widget/responsive của Day118**. Không phải phê duyệt release, native Android/iOS hoặc nghiệm thu toàn bộ Stage G. Review là **SELF_CHECK**, không phải independent review.

## Phạm vi và nguồn

Đã kiểm chứng Day117 S0-STATES PASS, 714 source inputs và 30 publication pins trước entry. Baseline lưu 340 exact dirty preimages, không dùng Git HEAD thay cho worktree hiện hành. Giữ nguyên lịch sử Day116/117 và failure artifacts.

17 families đúng roadmap: P1-05, P1-07, P1-08, P1-09, P1-10, P1-12, P1-14, P1-15, P1-16, P2-01, P2-04, P2-05, P2-08, P2-09, P2-10, P2-12, P2-13. Mỗi family được chạy ở **360×800, 390×844 và 430×932**, tổng **51 default rows**. Dùng production widgets với API/map/clock doubles được khai báo; không vẽ ảnh UI thay cho code.

## Thay đổi thực tế

Chỉ sửa layout ở ba production files:

- `adoption_swipe_deck_screen.dart`: vùng ảnh dùng tỷ lệ theo constraint **356/326**, giữ đúng lòng card sau khi trừ hai viền 1dp; không scale text hoặc touch target.
- `adoption_profile_screen.dart`: hero dùng tỷ lệ **390/412**; Back/Share cộng top safe inset để không nằm dưới notch.
- `vet_detail_screen.dart`: nhãn metric cho phép wrap tự nhiên, không cắt “KHOẢNG CÁCH” ở chiều rộng 360dp.

Các owner còn lại đã đáp ứng bộ kiểm tra constraint/scroll nên giữ nguyên production code, không sửa máy móc để tạo diff. Giữ byte-identical navigation, shield Rescue, toàn bộ assets, backend, route, flags, API, lockfile và nghiệp vụ. Không thay Figma/SRS. Test Rescue Map tái dùng ảnh thú cưng có sẵn thay vì fixture legacy chứa contact sheet; không tạo hoặc sửa asset.

Source cuối: **766 inputs**, fingerprint `4c3d2f25fdd418feba2299248a7903fdaa457b43f9c36a026cc9648fe16c9b17`. Delta allowlist **69 paths**: 3 production, 14 test Dart, 51 golden Day118 mới và 1 golden Day24 360×844 cập nhật có căn cứ nhãn wrap. Hai golden nhận nuôi 390dp cũ giữ nguyên, không regenerate để che regression.

## Bằng chứng kiểm thử cuối

| Kiểm tra | Kết quả xác minh |
|---|---|
| Targeted responsive, không `--update-goldens` | **72 PASS, 0 skip**, `responsive-compare-r3`, 11:08:18–11:08:53 +07, exit0 |
| Full Flutter regression mới | **1.393 PASS + 1 skip có sẵn**, `full-coverage-r2`, 11:09:44–11:16:04 +07, exit0 |
| Line coverage | **16.143 / 18.235 = 88,528%** |
| `flutter analyze --no-pub` | **No issues found**, exit0 |
| `flutter build apk --debug --no-pub` | **Thành công**, exit0; APK được copy/hash riêng |
| Harness positive/negative fixtures | **16 PASS**, 0 skip, exit0 |
| Contextual-state retest trong full | 36/36 references; 142 applicable bindings; giữ 8 source-backed N/A; C03/C04/C05 đủ |
| Acceptance / provenance / cleanup validators | **PASS / PASS / PASS**, `acceptance-r1`, exit0 |

72 targeted tests đã nằm trong full1.393, không cộng lần hai. Một skip cũ là `production logout revokes refresh and access tokens across sessions`, cần backend local và seeded mobile E2E account; **không gọi skip là PASS**. Không phát sinh skip mới.

72 tests gồm 51 default viewport rows, 3 dynamic collection tests với 20 pet/long names, 6 simulated-IME composer tests, 6 photo-ratio tests, 3 full-metric-label tests và 3 photo-action/notch tests. Insets dùng FlutterView top24/bottom34; IME mô phỏng viewInsets300. Kiểm tra scroll reachability, primary-label wrapping, nav physical-bottom và vùng gửi không bị keyboard che. Không dùng blind scaling toàn UI.

## Visual QA và first failures

Đã tự kiểm tra ảnh gốc qua 17 comparison boards và 19 risk boards **không resize**: 51 top screenshots và 54 scroll-end/dynamic/IME screenshots, tổng105 ảnh. 41 top originals giữ hash của ảnh đã xem trước; 10 ảnh thay đổi ở P1-10/P2-05/P2-09/P2-10 được xem lại sau correction. Các vùng đầu nội dung đi ra khỏi viewport khi cuộn là hành vi scroll; collection preview dài có ellipsis theo pattern hiện có, không áp dụng cho CTA quan trọng. Comment input một dòng cuộn ngang, chat input wrap; không coi ảnh IME mô phỏng là bàn phím native.

Giữ nguyên mọi failure đầu tiên:

- `initial-responsive-r1`: test đọc lazy-scroll extent quá sớm; correction re-read extent bounded5 trước khi xác nhận cuối danh sách, không nới tiêu chí overflow.
- `hero-red-r1` → `hero-green-r1`: fixed-height làm crop khác khi đổi width; tỷ lệ constraint khắc phục. Anchor ratio được siết tiếp ở bước dưới.
- `visual-defects-red-r1` → `visual-defects-green-r1`: nhãn metric bị cắt và Back/Share top8 thấp hơn inset24. Regression test đỏ trên trước sửa, xanh sau sửa.
- `full-coverage-r1`: hai golden nhận nuôi lệch do dùng **outer358** thay vì **inner356**. Giữ stdout/exit1 và tám diff/master/test PNG riêng trong `first-failures/full-r1`. `anchor-ratio-red-r1` → `anchor-ratio-green-r1` chứng minh correction; bản cuối đạt cả golden390 cũ và full regression. Không cập nhật hai golden này.
- `analyze-r1`: một lint thiếu braces trong test helper; sửa cấu trúc, `analyze-r2` sạch.

Update-goldens chỉ là bước tạo/cập nhật baseline có kiểm tra; nghiệm thu dùng lượt compare-r3 **không update** và full-r2. Không xóa lỗi lịch sử để gọi campaign “không từng thất bại”.

## Provenance, cleanup và giới hạn

Exact preimages giữ các file bẩn trước lane; không reset worktree. Source delta được allowlist và hash lại, historical pins đối chiếu live hoặc exact document preimage khi ledger/roadmap có bản status mới. Writers Flutter/build đã kết thúc trước hash/copy/freeze; snapshot process không còn test/build workers. Không kill process, không khởi động emulator, không đổi settings/network/alias hoặc tạo cloud fixture. Junction D:/mp có sẵn giữ nguyên.

Scan 42 command logs không thấy private-key/live-token/JWT theo pattern high-confidence. Đây **không phải** audit toàn diện PII/dependency/security; không upload raw evidence. JS language server cấu hình nhưng chưa cài, nên dùng Node syntax/runtime tests, không nâng toolchain. Không có infrastructure/dependency change nên không mở thêm backend/audit/CI lane.

Native Android/iOS, system permission, GPS/TalkBack/VoiceOver, keyboard thật, platform-specific rendering và live backend **NOT_RUN trong Day118**; giữ cho các Day Stage G tương ứng. API/map/clock doubles không thay thế các bằng chứng đó. Không phát hiện blocker còn mở trong đúng scope Day118. **Day119 READY_NOT_STARTED**, không tự thực hiện.

## Artifact

- [51-row responsive matrix và risk tests](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/responsive-matrix.json>)
- [Acceptance validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/acceptance-validation.json>)
- [Provenance và delta](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/provenance-validation.json>)
- [Cleanup validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/cleanup-validation.json>)
- [Visual self-check và ảnh gốc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/visual-review.json>)
- [Full regression receipt](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/full-coverage-r2.result.json>)
- [APK debug cuối](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/app-debug-final.apk>) — SHA256 `f570b77b96bf680e73f2f1b8bc8aba5391b1e2837afd4bb146d5bc66879a39aa`, 201.486.523 bytes.

Retrospective: lỗi đo outer/inner card đã có bằng chứng RED/GREEN và oracle cụ thể trong test; không thêm rule toàn cục trùng quy định original-resolution/source-of-truth hiện có, không ghi memory mới.
