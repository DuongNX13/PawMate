# Day114 — PASS: đóng blocker D114-LAYOUT-01

Ngày13/10/2026. Gate hiện hành: `docs/management/gates/D114-EXIT-20261013.json`. Gate/report BLOCKED trước đó giữ nguyên lịch sử; chỉ kết luận hiện hành được supersede bằng bằng chứng mới. Day115 READY_NOT_STARTED, không mở trong lượt này. Đây là gate IMPLEMENT ST01..14, không phải release/merge/native-device approval.

## Kết luận đã sửa

Nhận định trước “nhãn bottom-nav bị cắt” là false positive từ quan sát ảnh, không phải lỗi production đã được chứng minh. Với Be Vietnam Pro thật trên chính HealthHub320×568/text2:

- Home/Health/Rescue/Profile có đủ2 dòng, RenderParagraph height72 bằng full TextPainter height72, didExceedMaxLines=false; Vet đầy đủ1 dòng36.
- Không inset: glyph cuối y561,445 nằm trước đáy568; text box bottom563. Safe area34: glyph cuối y527,445 nằm trước usable bottom534; text box bottom529.
- Font13 được scale đúng26, không clamp hoặc dùng FittedBox. Mỗi nút có full semantic label và target≥48dp, có thể bấm. Recovery tạo pet trên owner vẫn hoạt động.
- Hai dòng ở cỡ chữ200% là behavior hiện hữu được test cũ yêu cầu (`maxLines=2`, không thu nhỏ chữ). Không gọi wrap có chủ đích là mất ký tự. Top-bar ellipsis ở chiều ngang hẹp không phải mất semantic navigation label và không nằm trong blocker này.

Vì vậy không thay navigation để “sửa” một lỗi không tồn tại. Source navigation restored đúng SHA `9ad8ad6fc1a188b0e761daad476c29b8c6941e1cfabf2611be4e8dde2a403fe7`; icon, màu, năm tab, routing và geometry giữ nguyên. Normal-scale component screenshots ở320/360/390/430 có SHA trước/sau giống nhau.

## Regression và kiểm chứng cuối

Thêm `mobile/test/core/widgets/day114_bottom_nav_layout_test.dart`:10 ca gồm real owner/glyph bounds/safe area0&34, component widths320/360/390/430 và text scales1&2. Đo toàn bộ text, không chỉ Flutter overflow exception; kiểm tra full labels, tap targets, routes/callback và trạng thái đúng.

Controlled mutation chỉ để kiểm chứng oracle: giới hạn maxLines còn1 ở chữ lớn →4normal PASS/6large-text FAIL đúng lỗi clipping. Restore nguyên byte →10new+5existing navigation tests PASS. Đây là RED/GREEN của một mutation giả lập, KHÔNG được gọi là reproduction/fix của bug production cũ. First run mang tên `layout-red` thực tế exit0 và first owner probe fail SemanticsHandle đều được giữ, không relabel. Incident report ghi rõ nguyên nhân/correction.

- `capture-layout-final`:106 PASS, exit0;29 ảnh checkpoints,14/14 state-owner rows đủ trigger/CTA/test binding trên nguồn cuối.
- `full-mobile-layout-final`:931 PASS,1 skip có sẵn vì cần local backend/seeded E2E account; không skip mới, skip không tính PASS.
- `analyze-layout-final`:exit0, No issues found. `build-layout-final`:exit0; APK cuối được copy bất biến.
- Coverage15621/18023=86,67%. Glyph/equivalence validator2positive+12negative fixtures PASS; original state validator giữ shape/hash checks. Acceptance và cleanup/provenance PASS riêng.
- Source686files/fingerprint `8dc1b65d0b3ea48203707879b0116d0516a6d7a4c8b3441794d2bff42915fab2`; exact685 input của nguồn Day114 trước giữ nguyên, chỉ thêm1 test. Không production delta trong continuation này. Bảy production corrections của lane Day114 ban đầu vẫn giữ nguyên và được full regression kiểm tra lại.

## Phạm vi và giới hạn

14 state rows là actual owner widget + declared API/provider doubles, không phải cloud/native proof hay every-owner combinations. Cross-owner36-state matrix thuộc Day116. No external writes, no emulator/DB/mapping/background writer do lane tạo; protected historical gates/router/backend/flags/assets/lock/toolchain unchanged. Global HarnessAudit healthy/0findings chỉ hỗ trợ vận hành, không thay app acceptance.

Independent reviewer chưa hoàn thành vì quota ở lane trước; đây là SELF_CHECK, không claim independent signoff. Dart complexity/nativeAndroid/iOS/TalkBack/systemIME chưa có proof, được giữ như giới hạn không phải release approval. Backend security/build/DB proof không chạy lại vì không có input delta; audit dev-Moderate disposition và conditional backend skip theo lịch sử không bị xóa hoặc tính xanh giả.

Evidence: `output-evidence/ui-v033-v034-runtime/day-114/layout-20261013-nav-r1/` gồm source lock/equivalence, glyph metrics, normal pixel comparisons, counterfactual logs, immutable APK/LCOV,29screenshots,14state manifest, acceptance validation, cleanup validation và publication seal. `DAY114_CORE_STATES_REPORT.md` và D114-PROGRESS được giữ nguyên như bản nhận định trước bị bác bỏ.

Retrospective: phân biệt word wrap/accessibility layout với clipping thực trước khi mở blocker. Bài học được đặt ở regression đo glyph/bounds và validator negative fixtures, không thêm rule toàn cục trùng với Evidence/Verification hiện hành; không cập nhật memory khi chưa được yêu cầu.
