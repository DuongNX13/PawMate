# Day116 R13 — upload recovery có bằng chứng, chưa đóng UI parity

**Day116 BLOCKED, Day117 NOT_STARTED.** Tiếp nối bản sửa D116-P03 đã được nghiệm thu ở widget/plugin scope trongR12. R13 chỉ thêm test, không sửa production.

## Đã kiểm chứng

Ba ca trên actual PetForm/PetList/provider/router,320×568/text1/1.3/2 và IME250:

1. Draft có tên/giống/màu và fixture ảnh PNG thực. Save tạo đúng một pet; upload ảnh nhận503 tại PetApi double khai báo rõ.
2. Giữ đúng partial petId, nội dung draft và đường dẫn ảnh; có thông báo tiếng Việt; ở lại form. Ảnh chưa được lưu không bị báo thành công.
3. Tap actual nút cập nhật/lưu để thử lại. Create vẫn chỉ một lần; update đúng partial petId; cả hai upload cùng petId và cùng bytes/tên/MIME. Lần hai lưu ảnh vào cùng record, clear draft, tới production PetList và hiển thị tên tương ứng.

Đây là **3 PASS cho functional slice**, không phải native permission, cloud upload hoặc backend persistence proof. Test mới là characterization của hành vi sẵn có, không claim RED/GREEN cho một bugfix mới.

Source701files chỉ tăng một test file soR12; protected production/assets/nav/backend/lock/gates giữ nguyên. Full cuối **1132PASS/0FAIL/1existingSkip**, analyze cuối exit0. Skip vẫn `production logout revokes refresh and access tokens across sessions` do `Requires the local PawMate backend and seeded mobile E2E account.` Không skip mới. Tái sử dụng APK buildR12 vì toàn bộ production/build inputs được đối chiếu không đổi; không giả vờ đã build/chạy native lạiR13.

## Tại sao ST16/P106 chưa chuyển TESTED

SRS Phase1 v1.2 State_Coverage row19 định nghĩa upload failure và expected `CTA Tải lại ảnh/video / Xóa media.` Màn production hiện retry qua nút lưu/cập nhật hồ sơ và có affordance thay ảnh; chưa có proof dedicated retry/remove-media CTA theo reference. Functional recovery không đủ tự thay đổi expected UI hoặc đóng toàn bộ row.

Giữ row REVIEW_REQUIRED, thêm supplemental proof và remaining parity question. Không gán đây là lỗi permission; không sửa SRS/anchor hoặc tự thêm button trong test-only lane. Matrix vẫn **93TESTED receipts +5verifiedN/A +51REVIEW +1RECONCILIATION;52open**. Các receipts lịch sử còn cần final reference/visual/source-equivalence; không tính3ca thành3binding.

## First failures và giới hạn

- Lượt đầu2PASS/1FAIL: test đòi cả thông báo dài ởtext2 đồng thời nằm trong vùng scroll còn192dp khi IME mở. Actual paragraph288dp; kết luận này chưa chứng minh lỗi sản phẩm. Một correction: kiểm tra text không giới hạn dòng/ellipsis, chụp phần đầu, cuộn actual scroll view tới cuối và kiểm tra đoạn cuối trên fixed CTA rồi retry. Giữ nguyên mọi assertion về dữ liệu/petId/upload/no-duplicate; lần sau3PASS.
- Hai lint infos trong test đã được sửa hẹp, analyze/full chạy lại trên source cuối; log cũ giữ nguyên. Không product correction trongR13.
-9PNG/JSON/semantics triplets. Đã xem hai ảnh text2 phần đầu/cuối: nội dung đọc bằng cuộn, CTA vẫn chạm được. Debug banner của test MaterialApp xuất hiện ở góc; không dùng ảnh này để chứng nhận final visual equivalence với Figma.
-SELF_CHECK, không independent review. Không emulator/server/remote fixture; toàn bộ command có terminal; không network/model generation/native acceptance. TypeScriptLSP chưa cài, không cài thêm; Node runtime/syntax/provenance checks có thực thi.

[Functional execution](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r13/pet-upload-witness-corrected-r13.result.json>), [Full cuối](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r13/full-final-r13.result.json>), [Phân tích tĩnh](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r13/analyze-final-r13.result.json>), [R12 sửa quyền ảnh](<D:/My Playground/PawMate/docs/qa/day116/DAY116_CONTINUATION_20261015_R12.md>).

Tiếp theo: đối soát CTA media với reference/SRS trước khi thay production; tiếp tục các owner independent thuộc52nghĩa vụ, không dừng cả lane chỉ vì câu hỏi parity này. Day117 chỉ được mở khi gateDay116PASS thực sự.

Retrospective: đo khả năng đọc qua scroll thay vì buộc text2+IME phải hiển thị cả đoạn dài trong một viewport; không lấy functional retry thay UI-contract parity. Existing rules đã đủ, không ghi rule/memory mới.
