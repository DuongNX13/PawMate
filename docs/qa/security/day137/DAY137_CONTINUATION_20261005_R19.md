# Day 137 — R18 đóng nhánh lỗi, R19 đối chiếu provider

Day 137 vẫn **BLOCKED / IN PROGRESS**: **300/325** tổ hợp route–role baseline đã nghiệm thu; **25** chưa đủ bằng chứng. Không mở Day tiếp theo. Đây không phải kết luận sản phẩm có 25 lỗi: các packet nghiệm thu còn thiếu, còn R18 là lỗi cấu hình harness.

## Đã xử lý trong lượt này

- Đóng R18 sau lần sửa thứ nhất vẫn lặp cùng lỗi; giữ cả first-failure và không reset clock/quota. Hai producer dừng trước `app.ready`, login, fixture hay request cloud: **0 ca sản phẩm, 0 runtime request, 0 cloud request**, không tạo object.
- Nguyên nhân trực tiếp: `buildApp` gọi `validateAppConfig` trước dependency wiring. Production bắt buộc có Supabase; xóa URL/keys để ép review-photo local fallback là cấu hình không được hỗ trợ. Việc bổ sung gateway không sửa được cấu hình này. Không sửa hoặc nới validator production.
- Sửa lại kết luận “supported native local review-photo path” của ledger R18: đó không phải đường chạy production hợp lệ. Những dòng limitation trong artifact producer lỗi không phải bằng chứng bytes đã được kiểm chứng.
- Ba diagnostic tests với validator production thật PASS, native exit 0; đây là bằng chứng nguyên nhân cấu hình, **không phải product acceptance** và không được tính thành regression fix sản phẩm.
- Đọc lại fixture SQL/Redis = 0, sáu cleanup flags đúng cho cả hai lượt; port, PID, writer và data directory không còn. 1107 protected source files cùng fingerprint cuối không đổi. R18 freeze **119 files**, second-read hash PASS.
- R19 chỉ đọc bằng chứng, không traffic: kiểm tra **612 artifact lịch sử**, **123 runtime dependency records** không đổi. Bốn source delta là hai package files và hai repository Decimal; thêm hai regression tests. Không ghi đè proof/gate lịch sử.

## 25 baseline còn thiếu — oracle cụ thể

| Nhóm | Số row | Proof đã có | Cần bổ sung trước nghiệm thu |
|---|---:|---|---|
| Private Chat download | 5 | Hai member trả bytes đúng SHA/count; nonmember/wrong-thread/revoked/public-path deny; SQL 28 tables không đổi; object cleanup | Header/response checkpoint đầy đủ và native media/member row projection của oracle cuối |
| Verify email | 5 | Provider thật, subject/verified/SQL readback, replay deny, 5 account đã xóa | DTO đầy đủ; JWT verify/claims/expiry và Redis session/index/TTL của đúng phiên |
| Upload ticket + complete | 10 | Caller-bound ticket, foreign denial, signed upload/sanitizer/derivative thật, metadata removal, cleanup | Ticket/complete DTO + upload-session row/expiry/effect; packet anonymous trong provider slice; liên kết oracle cuối |
| Vet review photo | 5 | Chưa có lượt production-configured hợp lệ trong R18 | Giữ Supabase config hợp lệ; kiểm chứng provider thật, native bytes và owned-object cleanup cho 5 role |

R19 không thêm canonical binding nào. Các predicate provider/bytes đã ghi được giữ làm proof có giới hạn, không được đổi fingerprint cũ thành lượt traffic trên build cuối. Quota proof cũ đi qua Review repository đã thay đổi: chỉ thấy guard/store không đổi chưa đủ để ký nghiệm thu quota trên build cuối.

## Điều kiện còn mở ngoài 25 row

- Full applicable resource-state / field / effect / privacy contract, quota integration, early-security signoff và delta D113–126 chưa hoàn tất.
- R13 final-source quality evidence giữ nguyên: build/lint exit 0, full 468 PASS + 10 conditional pending; DB4 thực thi riêng 10 PASS/0 skip. Coverage lines 83.45%, statements 83.42%, functions 88.2%, **branches 69.13% dưới 80%**. Không gọi toàn bộ quality gate là PASS. Complexity tooling và LSP không khả dụng; không cài tool global để che hạn chế.
- Không có production, backend contract, router, flag, policy, bucket hoặc existing-object mutation trong R18/R19.

## Bước tiếp theo đã khóa

Không retry R18 hoặc mở lại correction budget đã hết. Trước lượt acceptance riêng tiếp theo phải chạy validator trên **mọi effective app config** trước boot SQL/Redis; giữ cấu hình Supabase production và dùng đường provider thật cho review-photo. Khóa packet đầy đủ cho các row ở `remaining-work.json`, kể cả state/side-effect, trước khi chi traffic; không chỉ kiểm status hoặc hash. Budget/authority phải được đối chiếu với envelope đang còn hiệu lực; không dùng lại ngân sách cũ đã đóng.

Sau D137 PASS, dependency roadmap là **D113–126 rồi D138–147**; D138 còn cần D126 PASS. Không mở D138/139 từ một progress gate BLOCKED.

## Artifact và lệnh

- R18: `output-evidence/security/day137/d137-mediabytes-20261005-r18/{acceptance-validation,cleanup-provenance-validation,envelope-closure,evidence-manifest,freeze-validation}.json`.
- R19: `output-evidence/security/day137/d137-provider-reconciliation-20261005-r19/{contract,source-impact,reconciliation,validation,remaining-work,evidence-manifest,freeze-validation}.json`.
- `node scripts/qa/day137/close-day137-mediabytes-r18.mjs`: exit 0, kết luận **BLOCKED_TEST_HARNESS_FROZEN**, không phải product PASS; script wx đã chạy, không rerun.
- `node scripts/qa/day137/reconcile-day137-provider-r19.mjs`: exit 0, **PARTIAL_HISTORICAL_RECONCILIATION**; 1 positive + 6 negative validation controls; script wx đã chạy, không rerun.

Không sửa lịch sử lỗi để tạo báo cáo “zero failure”; không upload evidence raw chưa kiểm tra PII.
