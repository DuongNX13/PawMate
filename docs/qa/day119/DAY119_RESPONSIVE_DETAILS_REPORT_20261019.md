# Day 119 — Full Responsive detail families

## Kết luận

**PASS trong phạm vi Day 119:** DT-01 Pet Detail, DT-03 My Adoption Requests, DT-04 Rescue Expanded và DT-05 Rescue Selected ở **360×800, 390×844, 430×932**. Kết hợp với 17 nhóm màn chính Day 118, đủ **21/21 Full Responsive families** được kiểm tra lại trên source cuối. Không mở Day 120.

Đây là nghiệm thu Flutter widget/layout và interaction bằng API/map/clock doubles, **không phải** nghiệm thu thiết bị Android/iOS, TalkBack, bàn phím native hoặc backend live. Bản đồ trong ảnh là asset fixture; không dùng ảnh này làm bằng chứng live tile/network.

## Entry và phạm vi bảo toàn

- Trước khi sửa đã xác minh Day 118 gate PASS, 2.850 publication pins và 766 source inputs khớp fingerprint `4c3d2f25fdd418feba2299248a7903fdaa457b43f9c36a026cc9648fe16c9b17`.
- Lưu 392 preimage đúng nội dung dirty worktree, không lấy HEAD thay cho nội dung hiện tại. Không reset, checkout hoặc bỏ thay đổi cũ.
- Giữ nguyên bottom navigation, thứ tự năm tab, shield Rescue, assets, token/style, router, feature flags, API, business logic, backend, lockfile và SRS.
- Không gọi Supabase, image/model API, không tạo fixture cloud hoặc khởi động emulator. Không chỉnh Figma trong lane code Day 119.

## Đã thực hiện và kiểm chứng

| Nhóm | Kiểm tra ở cả ba viewport |
|---|---|
| DT-01 — Pet Detail | Identity/avatar, tên và thông tin dài, cuộn cuối, toàn CTA nằm trên safe area; mở Pet Edit thật và quay về giữ vị trí cuộn. |
| DT-03 — My Adoption Requests | Danh sách 12 đơn, tên dài, đủ năm status và notice hết hiệu lực; CTA tự xuống hàng theo chiều rộng, cuối list và nút chat còn thao tác được. |
| DT-04 — Rescue Expanded | Mở đủ 5 ca, ca thứ năm và nút Thu gọn reachable; vào màn chi tiết thật rồi back giữ expanded state/scroll; collapse phục hồi vùng map và nav cố định. |
| DT-05 — Rescue Selected | Chọn marker, card tên dài, Close/Details không bị nav che; detail/back giữ selection, filter và scroll; trường hợp detail đã bị xóa vẫn quay về đúng context. |

Insets lấy từ FlutterView top 24dp/bottom 34dp, không chỉ bọc MediaQuery giả ở một nhánh. Các màn dùng production widget và theme; không scale mù toàn màn.

Ba route đích ngoài phạm vi adoption trong harness là QA sentinel, không được tính thành nghiệm thu màn production. Các state owner loading/empty/error và C03/C04/C05 được đối chiếu bằng tên test/source trong full run: **36 references, 150 bindings = 142 TESTED + 8 NOT_APPLICABLE_VERIFIED**. Không biến 8 N/A thành PASS.

## Lỗi tìm thấy và sửa

**D119-P01 — Pet Detail bỏ qua inset đáy.** Padding cuối list cố định 32dp trong khi inset là 34dp. Với dữ liệu dài ở 360 và 390, toàn nút “Quay lại danh sách” lấn 2dp vào vùng home indicator; 430 chưa tái hiện lỗi.

Chỉ sửa **một dòng production** trong `pet_detail_screen.dart`: cộng `MediaQuery.paddingOf(context).bottom` vào padding 32dp hiện có. Không thay layout nền, navigation hoặc hành vi lưu/sửa. So với exact dirty preimage, phép thay một dòng đã được kiểm chứng bằng `production-diff-proof.json`.

- RED: `pet-oracle-r1`, exit 1; toàn nút ở 360 kết thúc tại y=768, vượt safe boundary y=766. Hai viewport nhỏ thất bại, 430 qua.
- GREEN: `pet-safe-green-r1`, exit 0; cả ba viewport qua cùng oracle, không nới expected.
- Cùng ca được chạy lại trong final targeted và full suite.

Lượt đầu `initial-risk-r1` còn có **TEST_DEFECT**: đọc URL nền từ `routeInformationProvider` sau `push`. Đã thay bằng `GoRouterState` của `CreatePetScreen` thực sự đang hiển thị, truyền query `returnTo` qua route thay vì hằng số. Giữ nguyên log lỗi, không sửa router production để làm test xanh.

`analyze-r1` bắt hai cảnh báo style thiếu ngoặc khối trong test mới; đã sửa ngoặc, giữ log và chạy lại `analyze-r2` sạch. Không bỏ qua stderr hoặc đổi exit code. TypeScript LSP cục bộ chưa được cài; Node syntax check và test validator đã chạy trực tiếp, không nâng toolchain.

## Kết quả chạy cuối

| Lệnh/gate | Kết quả |
|---|---|
| `flutter test test/visual/day119_detail_responsive_test.dart test/visual/day118_main_responsive_test.dart --no-pub --reporter json --concurrency=1` | **99 PASS, 0 skip** = Day 119: 27 + Day 118: 72; không có `--update-goldens` trong lượt nghiệm thu. |
| Day 119 denominator | **12 default golden rows + 15 risk/interaction tests**, đủ 4 nhóm × 3 viewport. |
| `flutter test --coverage --no-pub --reporter json --concurrency=1` | **1.420 PASS + 1 skip có sẵn**, exit 0. |
| Line coverage | **16.153/18.236 = 88,5775%**, cao hơn ngưỡng 80%. |
| `flutter analyze --no-pub` | Exit 0, No issues found. |
| `flutter build apk --debug --no-pub` | Exit 0, APK debug xuất thành công và lưu bản bất biến trong evidence. Không claim đã chạy APK trên thiết bị. |
| `node --test scripts/qa/day119/validate.test.mjs` | **25 PASS**, gồm positive fixtures và negative: thiếu/trùng row/test, sai viewport/inset/source, skip, thiếu media/receipt và sửa protected source. |
| Visual SELF_CHECK | **36 PNG gốc**, 12 board không resize: default/end, long identity, dynamic list, recollapsed và long selected. |
| Acceptance / provenance / cleanup | **PASS / PASS / PASS**. |
| Global HarnessAudit | Exit 0, healthy, 0 findings. Không có Day 119 story ID riêng nên không claim story acceptance. |

Test skip duy nhất là `production logout revokes refresh and access tokens across sessions`, tại `mobile/test/features/auth/auth_logout_api_integration_test.dart`: cần backend local và tài khoản E2E được seed. Đây là **NOT_RUN**, không phải PASS; đã tồn tại từ các gate trước, không có skip mới trong Day 119.

## Visual check và giới hạn

Đã xem 12 board ở original resolution, gồm toàn bộ 36 PNG. Kiểm tra wrap tiếng Việt, avatar tròn, card/CTA, vùng cuối list, safe area và navigation. Các checkpoint expanded/selected có thể đã cuộn do `ensureVisible`; hậu tố `top` là checkpoint đầu được chụp, không đảm bảo scroll offset 0. Phần header/hero ra ngoài viewport khi cuộn là hành vi bình thường; nội dung và CTA vẫn reachable. Breed preview phụ của rescue row giữ ellipsis hiện hữu; tên đầy đủ trên selected card và CTA quan trọng không bị cắt.

Đây là **implementation SELF_CHECK**, không phải independent review. Không claim âm thanh/focus TalkBack, IME native, Android runtime, iOS/VoiceOver, desktop/tablet, CI, release approval hoặc audit dependency/security mới. Backend/lockfile không đổi; không có infrastructure/dependency change nên không mở chiến dịch audit ngoài scope. Các proof platform/stress tiếp theo giữ ở Day 121–123 đúng roadmap.

## Provenance, cleanup và chống tái diễn

- Source cuối: **780 inputs**, fingerprint `4b3c2e3396a9a617aa01cc6ab031613df0b6cff9be8ae33088fd910bb18c7982`.
- Delta đúng **15 file**: 1 production line, 2 test/helper mới, 12 golden mới. Không sửa golden cũ Day 118 hoặc sealed QA scripts.
- Publication Day 118 giữ nguyên; các document hiện hành được cập nhật có preimage đúng hash lịch sử.
- Các command đã kết thúc, scope process scan không thấy writer Day 119 còn chạy; không kill process dùng chung. Không có system setting, emulator hoặc cloud fixture cần rollback.
- Quét log cho private key/live-token/JWT không có hit; đây là bounded scan, không phải bảo đảm đầy đủ mọi PII. Không upload raw evidence.
- Rule retrospective: kiểm tra safe area phải đo **toàn control**, không chỉ chữ. Đã mã hóa thành regression test có RED/GREEN; không thêm rule vĩnh viễn trùng lặp. Oracle route kiểm tra màn thật và tham số thực nhận, không suy từ URL nền.

## Artifacts

- [Gate Day 119](<D:/My Playground/PawMate/docs/management/gates/D119-EXIT-20261019.json>)
- [Responsive matrix](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/responsive-matrix.json>)
- [Acceptance validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/acceptance-validation.json>)
- [Provenance validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/provenance-validation.json>)
- [Cleanup validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/cleanup-validation.json>)
- [Visual SELF_CHECK](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/visual-review.json>)
- [Source cuối](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/source-final.json>)
- [APK debug](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/app-debug-final.apk>)
- [Publication seal](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/publication-seal.json>)

**Tiếp theo:** Day 120 — Proportional Scaling 21 families, hiện **READY_NOT_STARTED**. Chưa mở hoặc triển khai Day 120 trong lượt này.
