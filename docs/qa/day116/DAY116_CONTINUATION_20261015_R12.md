# Day 116 — R12: đóng D116-P03 tại ranh giới widget/plugin

**Day116 vẫn BLOCKED; Day117 NOT_STARTED.** D116-P03 được sửa và kiểm chứng trong phạm vi Flutter widget/provider với plugin double khai báo rõ; không tuyên bố native permission hoặc toàn Day PASS.

## Kết quả

- R11 RED giữ nguyên:6 cancel PASS,6 denied ERROR. Callback gallery của PetForm/RescueCreate thiếu catch `PlatformException`.
- R12 sửa đúng hai file production đã được duyệt: `create_pet_screen.dart`, `rescue_create_provider.dart`. Thông báo tiếng Việt/live-region; giữ tên/giống/ảnh cũ; retry chọn lại; cancel không tạo lỗi mới; chặn duplicate picker. Pet bỏ kết quả sau dispose; Rescue bỏ kết quả/exception sau đổi session/dispose và sau await file.length. Không đổi navigation/shield/assets/màu/router/API/backend/flags/lock/SRS.
- Focused cuối **27 PASS/0FAIL/0SKIP**:12 actual widget/gallery taps ở320×568/text1/1.3/2;15 recovery/lifecycle cases. Video/ảnh, denied/restricted/generic plugin error, giữ media và retry, duplicate, late completion đều có assertion.
- 18 PNG/JSON/semantics triplets gồm6 feedback scrolled-into-view. Bounds của toàn bộ thông báo nằm trên fixed CTA. Hai hình text2 đã xem trực tiếp ở độ phân giải gốc: wrap/scroll có chủ đích, không nội dung bị fixed CTA che sau cuộn. Không chứng nhận toàn bộ visual/history equivalence từ18ảnh.
- Affected Pet/Rescue **250 PASS**. Full **1129 PASS/0FAIL/1skip có sẵn**, exit0. Skip `production logout revokes refresh and access tokens across sessions` vì `Requires the local PawMate backend and seeded mobile E2E account.` Không skip mới, không tính skip làPASS.
- Analyze cuối exit0; debug APK build exit0. Coverage15880/18142=**87.53%**. Current validator **82 PASS**; không chạy lại campaign R5 đã STOPPED.

## Evidence và provenance

Source700files fingerprint `a248fd34a7d49d945c5f674b41bff773e5860ae5c5b88d8816026bdb8ace64c8`. Exact dirty preimages và deviation được ghi trước production edit. Delta gồm2production+2testfiles; protected hashes giữ nguyên, không xóa file. APK201481486bytes SHA256 `a3ce17901e8c79f148c9e3cf293d34dc6cd6d464f74a3a70f629176790e504ba`.

Chạy từ mobile root bằng wrapper lưu stdout/stderr/result riêng:

```text
flutter test --no-pub test/features/day116_gallery_recovery_test.dart test/features/day116_media_permission_witness_test.dart --reporter json
flutter test --no-pub test/features/pets test/features/rescue --reporter json
flutter test --no-pub --coverage --reporter json
flutter analyze --no-pub
flutter build apk --debug --no-pub
```

Controlled mutation bỏ duplicate/stale guards:7PASS/8FAIL exit1; restore15PASS exit0. Lượt mutation đầu bị ngắt khi loading, không có verdict và **không tính RED**; original logs/owned process readback giữ nguyên. Bản mutation không có hash tại dispatch: chỉ dùng làm behavioral counterfactual, không claim at-run provenance hoàn chỉnh. Lỗi chính có R11RED và dirty preimage thật đã pin.

Analyze đầu có một unnecessary_import trong test, đã sửa hẹp và giữ log. Publication đầu đọc nhầm JSON reporter thành expanded summary; correction đọc testStart/testDone/done, fixture parser bổ sung, publish lần sau exit0. Không rerun product failure để lấy xanh. LSP TypeScript không cài: không cài thêm toolchain; Node execution/82fixtures là kiểm chứng thực tế cho harness.

[Progress và kiểm chứng](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12/progress.json>), [Manifest](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12/manifest.json>), [Acceptance BLOCKED](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12/acceptance-validation.json>), [APK đã build, chưa chạy native](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12/production-debug.apk>).

## Phần còn lại

Matrix giữ nguyên **93 TESTED receipts +5verifiedN/A +51REVIEW +1RECONCILIATION =150**, còn52nghĩa vụ độc lập. Receipts lịch sử chưa đồng nghĩa final visual/source-equivalence. Gallery permission không phải ST16 Media Upload Failure: alias nhầm R11 được ghi riêng, rawlog không sửa, **zero ST16 credit**. ST03/P101 reconciliation, các owner recovery/media/empty/network,36references và final equivalence vẫn cần hoàn thành theo plan. Không chuyển Day117.

Không khởi động emulator/server hoặc tạo fixture remote; owned interrupted process đã vắng mặt; mutation đã hoàn nguyên; Flutter/Node commands có terminal. Không sửa runtime/global config. SELF_CHECK, không independent review. Dependency/security upgrade/native E2E không chạy vì không có thay đổi liên quan và lane đã giới hạn local; không chứng nhận các gate đó bằng widget tests.

Tiếp theo: thực hiện ST16/P1-06 upload failure→retry bằng actual save, xác minh partial pet ID/media và không duplicate create; rồi các owner Rescue upload/publication theo contract. Không lấy gallery proof thay upload proof.

Retrospective: dùng schema reporter thật để đọc evidence, giữ permission và upload thành hai nghĩa vụ khác nhau. Existing source-of-truth/first-failure rules đã bao phủ; parser kiểm tra bằng code, không thêm rule/memory mới.
