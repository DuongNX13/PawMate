# Day137 — Native5 đã chạy; lỗi sản phẩm đã xác định, chưa PASS

Cập nhật12/10/2026. Decision: **BLOCKED — FAIL_PRODUCT_PRIVATE_MISSING_OBJECT_MAPPING**. Báo cáo này thay trạng thái hiện hành, không ghi đè gate R32 hoặc các lượt thất bại lịch sử. Chưa mở Day tiếp theo.

## Kết quả thực thi

- Protocol400/403 được sửa xuyên transport→RESULT→closer; public API replay400 giữ nguyên. Hai finding RESULT identity/first-slice AUTH gate đã có RED/GREEN và focused independent review kết luận RESOLVED.
- Local entry cuối qua producer/closer/cleanup:33 journeys,139 claims,54 API,85 SDK synthetic; exit0, cloud0. Đây là kiểm thử harness, không thay bằng chứng Supabase.
- Regression harness293PASS/0skip; mandatory historical harness254PASS/0skip được đối chiếu riêng, không gọi254 là số test DB.
- Backend598PASS/62suite/0skip; bốn DB suite10PASS. Coverage69 source:lines89.78%,statements89.58%,functions95.08%,branches80.08%. Audit0Critical/0High/20Moderate;20 finding thuộc dev Jest/coverage chain, có triage/owner/expiry26/10; không tuyên bố zero vulnerabilities hoặc chữ ký người thật.
- Lượt native5:33 journeys đã chạy, **32 raw PASS/1 FAIL**, provider15/photo5/private12PASS+1FAIL. API54, cloud91/91 gồm65ordinary+26cleanup; remaining0. Runner exit1, không reset guard hoặc chạy full campaign thứhai.

## Lỗi hiện hành: không còn blocker mơ hồ của TalkBack/provider

**Case:** PRIVATE_MEDIA:cleaned. Sau xóa đúng file private, owner yêu cầu đọc lại. Oracle bất biến yêu cầu404/ADOPTION_007, private no-store, không hiệu ứng SQL. Actual503/ADOPTION_007. Không quan sát thấy trả bytes private trái quyền trong failure này; không đồng nghĩa toàn sản phẩm đã an toàn.

**Nguyên nhân:** Supabase Storage trả HTTP400 nhưng semantic statusCode404. SDK cài trên máy giữ riêng hai trường status và statusCode. readPrivateObject trong backend/src/infrastructure/rescue-media-storage.ts:280–295 chỉ kiểm error.status===404; lỗi bị phân loại operation_failed. Adoption chat service ánh xạ operation_failed thành503, object_missing thành404.

Native readback cùng run đã đi qua assertion String(error.statusCode)===404; raw SDK error body không lưu riêng. Vì vậy phân loại semantic404 trên native dựa vào assertion đã chạy và nguồn đã ghim, không phải một rawbody mới được thu lại.

**Tái hiện offline:** actual production method + actual StorageApiError class, supplied fake client, fetch bị cấm. Bốn input:HTTP400/statusCode404 **FAIL**, HTTP404 **PASS**, ordinary400 **PASS**, outage503 **PASS**. Exit1 đúng kỳ vọng; chưa có GREEN vì lane không cho sửa production. Lượt probe đầu lỗi transpile CJS/top-level await được giữ; correction bọc async chỉ sửa test artifact, không thay product/oracle.

Nguồn và bằng chứng:

- [Failure native chính](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/d137-review-photo-final-native-5/PRIVATE_MEDIA-cleaned.json>).
- [Phân tích/binding/readback](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/execution-20261012-0905/native5-failure-analysis.json>).
- [Tái hiện offline bốn input](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/execution-20261012-0905/private-missing-object-repro-r2.stdout.log>).

## Inventory325/59: raw proof không phải final acceptance

| Nhóm | Số lượng | Trạng thái |
|---|---:|---|
| Canonical tái xác minh từ history |300|Raw predicates revalidated; final review chưa hoàn tất|
| Canonical native mới |25|Raw PASS; campaign closure/final review còn chặn|
| State tái xác minh từ history |50|Raw predicates revalidated; final review chưa hoàn tất|
| State native mới |8|Raw PASS; campaign closure/final review còn chặn|
| State cleaned |1|FAIL sản phẩm:503 thay404|

[Worklist đầy đủ325+59 ID](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/execution-20261012-0905/acceptance-worklist-blocked.json>) giữ accepted=false. Không cộng32journeys thành325/325 được nghiệm thu hoặc gán PASS cho state thất bại.

Whole-Day validator positive và bộ negative17case còn **STAGED/NOT_RUN** vì campaign không tạo successful fixture/campaign-validation/auth-state-binding. Thử validator trên failed native thực tế đã bị từ chối exit1; đây chỉ là fail-closed check, không chứng minh positive/mutation suite đã PASS.

## Cleanup: hai kết quả tách biệt, không sửa lịch sử FAIL

1. Original cleanup-validation.json vẫn **FAIL**: outer recovery gọi lại readback sau normal cleanup, lần thứba bị cap chặn trước dispatch; data directory được giữ lúc đó.
2. Normal cleanup đã có exact-owned Auth/object readbacks; tất cả5 Auth và9 objects có absence proof. Private SDK26–34 chứng minh delete200→list rỗng→download semantic404, không upload sau đó. Coordinator reconciliation không cần request mới; reviewer cuối chưa hoàn tất nên không tuyên bố independent cleanup acceptance.
3. Addendum local lúc10:54:42Z: process ownership/creation identity không còn sống, ports55447/56387 không listener, no reparse target. Chỉ xóa native5/runtime/postgres-data:1969files/75,952,865bytes; **149 file bên ngoài byte/hash không đổi**. Writer0, dataRemoved=true, cloud thêm0. Original failure/cleanup retained nguyên.

[Local cleanup addendum](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/execution-20261012-0905/native5-local-cleanup-addendum.json>). Old notifications2 cleanup đã CLOSED trước lượt này, không phải blocker mới.

## Independent review

- Initial: /root/day137_protocol_preflight_20261012, fresh fork_turns=none/cùng model,29/30operations; hai findings.
- Focused: cùng assigned reviewer giữ context review,10/15operations; F1/F2 RESOLVED, **NO MATERIAL FINDINGS chỉ trong phạm vi hai correction**.
- Final: /root/day137_final_evidence_review_20261012, fresh fork_turns=none/cùng model. Interim báo defect sản phẩm strongly supported; sau đó bị account usage limit, không có final report. Last reported11/30operations; không giả số tổng chính xác. Verdict **INCONCLUSIVE**, không dispatch lại hoặc dùng focused verdict ký whole Day.

[Receipt review bị ngắt](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/execution-20261012-0905/final-review-interruption.json>).

## Ranh giới và bước cần làm để đóng

Plan được duyệt chỉ cho sửa harness, cấm sửa production; product defect mới cần deviation trước sửa. Cloud91cap đã hết. Vì vậy không thể tiếp tục bằng một request ngầm, đổi expected503 hoặc ký PASS.

Deviaton hẹp cần duyệt: sửa đúng missing-object classification và regression tests; bảo toàn generic400/403/outage503 thành retryable failures, không public fallback. Chạy RED trên source hiện tại→GREEN sau patch, backend build/lint/focused/full DB regression; cập nhật source fingerprint/equivalence. Chỉ rerun private13 journeys/3 exact-owned objects trong envelope mới sau inventory/preflight; reuse provider/photo/source-history không bị ảnh hưởng phải có dependency proof, không giả cùng run/source. Hoàn thiện325/59 binding, positive/negative validators, cleanup, final independent review và early sign-off.

Không chạy lại native driver, không đọc lại lịch sử chat dài, không sửa backend API contract/schema/router/flags/policy/bucket hoặc toolchain. Roadmap giữ D137→D113–126→D138–147→D127–129; D138 cần D126PASS.

## Evidence preservation và retrospective

654 source refs cùng17 harness pins vẫn đúng version; gate R32 SHA không đổi. Native top-level text evidence pattern scan không phát hiện JWT/key/private-key/non-fixture-email; giới hạn scan không phải privacy certification, raw evidence không upload. Freeze receipt được lưu riêng trong execution folder.

Lesson được đặt ở đúng repo test: vendor HTTPstatus và semantic statusCode phải có fixture kết hợp thực tế, không chỉ mock HTTP404. Trigger là adapter mapping missing-object; proof là actual SDK error fixture RED/GREEN và native cleaned-state oracle. Chưa thêm permanent rule/memory; quy tắc regression/fail-closed hiện hữu đã phủ nguyên tắc chung.
