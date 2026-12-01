# Day116 R21 — Recovery từ Create và media bình luận/thảo luận

Kết quả: **BLOCKED toàn Day116**, không mở Day117. Bổ sung bốn binding có hành vi thật trong widget: ST15/P202, ST13/P202, ST16/P206, ST16/P208. Ma trận giữ nguyên150 identity:127TESTED+5N/A+17REVIEW_REQUIRED+1RECONCILIATION_REQUIRED;18 còn mở, ngoài nghĩa vụ final source/reference/visual equivalence.

## Đã thực thi

- Actual Create → Location Picker: permission denied; nhập manual từ trống/Apply/Confirm rồi Continue tới Info; Retry nhận đúng fixture; Cancel giữ draft/zero API.9 tests ở320×568, text1/1.3/2, IME200.
- Actual Create → Info → Review → publish failure: giữ input/media; Back và Save draft thực sự lưu cùng draft; Publish lại tới Rescue Home, không duplicate create/upload.3 tests cùng ba text scale.
- Actual P206/P208 chooser ảnh/video → upload failure → Retry cùng localID/path/type/size hoặc Remove không upload lại → Send/privacy confirmation lưu đúng body/media rồi clear draft.24 tests,48dp/semantics/hit-test/IME.
- Sửa D116-P11 trong duy nhất RescueCommentScreen: failed media có cả Retry/Remove; thẻ đủ chỗ cho status/actions; compact scroll khi IME mở ở cả text1; bỏ global collection-reload CTA gây hiểu nhầm trong lỗi upload. Không thay provider/API/model/router/nav/shield/flags/assets/lock/backend/SRS.

## Bằng chứng / giới hạn

RED comment24 → GREEN24; RED global retry24 → GREEN24. Giữ mọi failure đầu, kể cả lỗi fixture và compile. Final test so với retry-routing RED chỉ bỏ một redundant import và formatter xuống dòng đúng một reason; publisher kiểm tra phép biến đổi chính xác, không nới assertion. Initial fixture corrections: dispose semantics handle trước kết thúc test; fake updateDraft phải trả full wire draft. Product keyboard failure16PASS/8FAIL đã đo38/79dp và sửa riêng; không đổi expected theo actual.

Final full1267PASS+1skip cũ `production logout revokes refresh and access tokens across sessions` vì cần local backend/seeded account; skip không là PASS. Affected227PASS; focused36PASS; current Node338PASS; analyze0; debug build0, APK mới. Coverage16078/18193 (~88.37%). Source711 fingerprint9c5edaa900100e265195884d96503c0154b64be9e4a53a2aa81f315e2901069e.99 accepted capture triplets:27 entry,72 comment; các folder thử trước không phải capture nghiệm thu.

Declared doubles: API/location/map canvas và file metadata. Không có GPS/system permission/gallery native/video decoder/cloud persistence/TalkBack proof. SELF_CHECK, không independent review. Không dependency/toolchain change; không fresh dependency audit/CI. TypeScript LSP không cài sẵn; Node syntax/tests chạy bằng runtime hiện có. Compact message ellipsis và whole-product visual equivalence vẫn cần review cuối, không claim mọi visual đã PASS.

18 bindings còn mở: ST01/P203,P213; ST02/P102,P203,P213; ST03/P101,P213; ST04/P106; ST15/P113,P201; ST16/P202,P203; ST20/P210; ST23/P110; ST24/P216; UX25/DT07,P214; UX28/P208. R5 historical validator body lookup, old STOPPED branches và C03/C04/C05 final-equivalence vẫn phải xử lý có căn cứ. DT07 là Vet Review List, không phải Rescue Report Review. Không retry lại nhánh đã hết correction budget.

## Artifacts

- [Evidence R21](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261016-r21>)
- [Entry tests](<D:/My Playground/PawMate/mobile/test/features/rescue/day116_create_entry_recovery_test.dart>)
- [Comment recovery tests](<D:/My Playground/PawMate/mobile/test/features/rescue/day116_comment_media_recovery_test.dart>)
- [Production correction](<D:/My Playground/PawMate/mobile/lib/features/rescue/presentation/rescue_comment_screen.dart>)
- [Publisher](<D:/My Playground/PawMate/scripts/qa/day116/recovery-progress-r21.mjs>)

Retrospective: misleading Retry cần oracle đúng request/outcome, không chỉ tap thành công. Quy tắc hiện có đã bao phủ; thêm deterministic assertion trong test thay vì rule mới.
