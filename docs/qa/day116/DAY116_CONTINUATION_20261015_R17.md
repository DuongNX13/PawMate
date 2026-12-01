# Day116 R17 — Kiểm thử hành trình theo màn sở hữu

Day116 **BLOCKED**, Day117 **NOT_STARTED**. Bổ sung7 binding:ST01/P206,P208;ST18/P204;ST19/P210;ST20/P209;ST11/P116;ST12/P116. Ma trận150:115 TESTED +5 NOT_APPLICABLE_VERIFIED +29 REVIEW_REQUIRED +1 RECONCILIATION_REQUIRED; còn30 binding và final source/reference/visual equivalence.

## Bằng chứng mới

18 test tại320x568/text1/1.3/2 dùng widget/provider production, scoped router theo route thật, API/store doubles khai báo. Tap CTA thật, hit-test48dp, semantics và outcome:

- Bình luận/thảo luận offline -> Retry -> một lần đọc thêm đúng case; draft giữ nguyên, không send ngoài ý muốn.
- Chi tiết cứu hộ -> Bình luận -> send lỗi -> Gửi lại trên vùng IME -> cùng payload/key, một fake-stored comment, xóa draft -> Back cùng ca.
- Hồ sơ nhận nuôi -> form -> submit lỗi -> giữ draft/store/key -> Gửi lại -> cùng payload/key, một fake-stored request, success và clear draft.
- Deck -> filter sheet -> Đơn của tôi -> empty -> Khám phá -> deck, sheet đóng; không request/decision writes.
- Profile -> Cài đặt -> global toggle lỗi giữ stored/lastSuccessful -> retry cùng payload -> một commit -> Back/reopen giữ saved value. Assertion failure/success riêng trong cùng3test; không nhân số test khi liên kết hai state.

39 accepted PNG/JSON/semantics triplets chỉ trong `captures-final-source-journeys` và `captures-final-source-profile`. Thư mục khác là lịch sử thử nghiệm, không tính vào39.

## Kiểm chứng

-18focused,384affected,1201full PASS/0FAIL +1existing skip `production logout revokes refresh and access tokens across sessions`; cần local backend và seeded mobile E2E account, không tính PASS.
-Analyze cuối exit0.215 current validator PASS. All-history attempt270PASS/1FAIL: R5 `checkSave` tìm body test đã bị thay thế ở source hiện tại. Giữ log/validator lịch sử, đưa lỗi vào final equivalence; không tuyên bố toàn bộ validator xanh.
-Hai test mới được sửa braces lint rồi chạy lại focused/captures/full/analyze trên nguồn cuối.706files, fp `448be5f9b87f12e2db56fe10a2ecd482389b9864977a1f6eaffae689f74a4dac`. Mọi production/build input baselineR16 không đổi, chỉ thêm hai test.
-Tái sử dụng có điều kiện APK R16 hash `042d1e3a445b13af56da0c88729da51dfe3ce296267955ee25ea1130903367ca`, không gọi là build mới.
-SELF_CHECK ảnh gốc text2: các recovery CTA reachable, nhưng nav labels wrap xấu/banner comment ellipsis; visual-equivalence PENDING. Không sửa ngầm cụm nav đã khóa. Không claim nativeTalkBack/liveAPI/backend persistence hoặc independent review.

## First failures và nhánh dừng

Giữ selector/router/filter-sheet/tooltip-name/post-navigation assertion failures; correction dựa source thật. Login ST02/P102 chưa đóng: fake API signature sửa xong nhưng auth-refresh Timer còn pending tại teardown; một unmount correction không đủ, STOPPED_TEST_DEFECT. Retain `login-stopped-test.dart.txt` ngoài test discovery, không skip mới, không tính test/ảnh Login PASS. Không retry nhánh này trong R17.

## Còn lại

ST01/P203,P213;ST02/P102,P203,P205,P213;ST03/P101,P213;ST04/P106;ST05/P205;ST13/P202;ST15/P107,P109,P113,P201,P202;ST16/P106,P202,P203,P206,P208;ST20/P210;ST23/P110,P205;ST24/P114,P116,P216;UX25/DT07,P214;UX28/P208. Tổng30, cộng final36reference/source/visual equivalence và obsolete R5 validator.

[R17 evidence](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r17>) giữ stdout/stderr/exit, first failures, captures, matrix/source/coverage và seal khi publish thành công. Cleanup không owned writer, không emulator/cloud/fixture/settings được tạo. TypeScriptLSP unavailable; dùng Node syntax/runtime tests, không cài toolchain. Không dependency/infra changes nên không mở external audit mới.

Retrospective: accessible name có thể từ label hoặc tooltip; không gọi IconButton thiếu nhãn chỉ vì label rỗng. Lesson đã đưa vào helper/test; không permanent rule/memory write.
