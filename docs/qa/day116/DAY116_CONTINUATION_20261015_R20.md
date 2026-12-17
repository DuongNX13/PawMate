# Day116 R20 — Pet upload recovery actions

15/10/2026. **Day116 BLOCKED / progress only; Day117 NOT_STARTED.**

## Kết quả

Đóng thêm ST-16/P1-06 ở phạm vi widget production. Ma trận hiện **123 TESTED +5 NOT_APPLICABLE_VERIFIED +21 REVIEW_REQUIRED +1 RECONCILIATION_REQUIRED =150; còn22 mục**, cộng final source/reference/visual equivalence. Không dùng tổng test để thay proof theo owner.

D116-P10 CLOSED_WIDGET_SCOPE: sau lỗi upload ảnh, form có **Tải lại ảnh** và **Xóa ảnh**. Retry gọi luồng submit hiện có với partial pet ID, giữ đúng bytes/file/type và chỉ một create. Remove chỉ bỏ pending local photo và lỗi liên quan, không xóa hồ sơ/object đã lưu; giữ ID, tên, giống, màu và cho phép Save cùng hồ sơ mà không upload lại. Các nút chỉ xuất hiện khi có lỗi upload và pending photo. Chặn submit lặp khi đang xử lý.

- **9 focused PASS**:6 test mới retry/remove ×text1/1.3/2 và3 regression R13.
- **80 affected PASS;1.231 full PASS +1 existing skip;306 current Node PASS/0skip.** Analyze exit0/no issues; debug APK mới build exit0.
- Coverage line **16.021/18.191 =88,071%**; CreatePetScreen435/454≈95,81%; RescueMapScreen284/313≈90,73%. Coverage không thay thế behavioral proof.
- **24 capture triplets**, trong đó15 thuộc6 test ST16 mới. 320×568/text1/1.3/2 với IME200, recovery scroll tới được, hit-test, vùng chạm≥48dp, semantic name/tap và CTA không bị keyboard che. SELF_CHECK ảnh gốc remove/error text2; không claim native keyboard, TalkBack hoặc independent review.

## RED/GREEN và source

`media-red-r20` exit1:6 failure đúng tại missing Tải lại ảnh/Xóa ảnh;3 R13 tests vẫn xanh. Source sản phẩm và test preimage được lưu trước sửa; `red-test.txt` phải khớp byte với test chạy GREEN. Cùng test không đổi sau correction: `media-green-r20`9PASS. Đây là pre-fix RED→post-fix GREEN thật; không cần tạo một mutation thứ hai để nhân bằng chứng.

SRS: State_Coverage ST16 và **06_Pet_Form!R92** yêu cầu CTA retry/remove. Deviation D116-P10 ghi trước production mutation. Chỉ production `create_pet_screen.dart` và test trực tiếp thay đổi so với R19; inventory709 fingerprint **37ffe691727b05f948a2f5f462b872f1b3f809c5e4eadbd6b51390bcfbabdf54**. Không đổi provider, API/data model, nav/shield, router/guards/flags, assets, lockfile, backend hoặc SRS. Rollback dùng exact dirty preimages dưới `before/`, không reset HEAD. Không xóa first failures hoặc sửa gate R19.

## Chưa đủ điều kiện exit

22 binding còn mở:

- ST01/P203,P213; ST02/P102,P203,P213; ST03/P101,P213; ST04/P106.
- ST13/P202; ST15/P113,P201,P202; ST16/P202,P203,P206,P208.
- ST20/P210; ST23/P110; ST24/P216; UX25/DT07,P214; UX28/P208.

Các mapping Health Hub/preferences/discussion cần căn cứ raw SRS; không tự coi N/A từ việc code chưa hỗ trợ. DT07 là **Vet Review List Sheet**, không phải Rescue Report Review; kiểm tra identity trước test. Các đọc rộng SRS trong lượt này bị truncate nên không dùng làm disposition; chỉ R92/ST16 và contract exact row đã xác minh làm basis P10.

Final visual còn title/message ellipsis trên Rescue Map text2 và navigation word-wrap trong ảnh R18; chưa sửa locked nav. Historical R5 body validator vẫn unresolved; R17 Login và H05/H12/H16 STOPPED không được retry/reset budget. Native/cloud/backend logout không được chứng minh bằng widget. Các proof C03/C04/C05 phải đối soát toàn bộ trước exit.

Local tests/build only, không tạo emulator/cloud fixture/services/aliases hoặc đổi settings. Cleanup/provenance publisher phải xác minh writers terminal và stable hashes. TypeScript LSP unavailable, không cài; dùng Node syntax/test. Security/dependency audit không chạy lại vì không đổi dependency/persistence/runtime wiring; không claim fresh audit hay CI. Không merge/commit/push.

Evidence: [R20 raw](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r20>), [Test](<D:/My Playground/PawMate/mobile/test/features/pets/day116_pet_upload_recovery_test.dart>), [R19 report](<D:/My Playground/PawMate/docs/qa/day116/DAY116_CONTINUATION_20261015_R19.md>), [Completion plan](<D:/My Playground/PawMate/docs/qa/day116/DAY116_COMPLETION_PLAN_20261014.md>).

Rule retrospective: pre-fix RED/GREEN, exact dirty rollback, narrow source retrieval và partial≠PASS đã có rule; không thêm permanent rule/memory.
