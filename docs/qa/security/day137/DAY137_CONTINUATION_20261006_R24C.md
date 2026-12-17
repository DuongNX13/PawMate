# Day 137 — R24C: kết quả provider thật và đóng hồ sơ lỗi harness

Day 137 vẫn **BLOCKED / IN_PROGRESS, 305/325 canonical được nghiệm thu**. Lượt provider R24 đã chạy thật và được đóng trước deadline; không còn fixture/process do lượt này sở hữu. Không chuyển sang Day tiếp theo và không nâng kết quả partial thành PASS.

## Kết quả thực chạy

| Nhóm | Actual | Nghiệm thu |
| --- | --- | --- |
| C011 verify-email × năm vai trò | 5/5 PASS: gateway Supabase thật, JWT kiểm chứng chữ ký, SQL/Redis và single-use replay | Scoped native proof; chưa promote vì packet 15 ca chưa hoàn chỉnh |
| C053 anonymous | HTTP 401, không gọi provider hoặc ghi SQL | PASS trong packet |
| C053 owner | HTTP 201; checkpoint FAIL do parser timestamp của harness | TEST_DEFECT; giữ nguyên raw FAIL |
| Tám ca C053/C054 còn lại | Không thực hiện sau first failure | NOT_RUN |

Tổng packet: **6 PASS, 1 FAIL do harness, 8 NOT_RUN / 15 required**. Canonical bindings thêm **0**. Năm photo R23 vẫn staged sau closure muộn; không được đưa vào numerator hoặc chạy lại bằng budget cũ.

Authority của lượt giới hạn đã được ghi ở [approval artifact](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/authority-approval.json>). Scope: project `qeoowayxfqyhfcgnrfnv`, tối đa 45 cloud / 80 local API / 60 phút, năm Auth synthetic không gửi email và hai ảnh owned; không đổi bucket/policy/config/data có sẵn. Pending controls R24 gốc giữ nguyên; authorized controls là bộ mới, không viết lại lịch sử.

Clock gốc `09:11:18.417Z` → deadline `10:11:18.417Z`, 06/10/2026. Budget cuối **34 cloud = 24 ordinary + 10 cleanup**, **16 local API**, tổng 50; không reset clock. Sau khi vào cleanup và xóa năm Auth fixture, không có lượt ordinary/provider tiếp theo. Không dùng 11 capacity còn lại để tạo thêm Auth hoặc tái khởi động campaign.

## Nguyên nhân và bản sửa có bằng chứng

1. **PowerShell native pipeline giữ inherited handles:** `pg_ctl` đã hoàn tất và PostgreSQL ready, runner vẫn chờ. Giữ first failure/ownership; một correction dùng bounded `Start-Process`, stdout/stderr riêng và process identity. Không giết process chia sẻ.
2. **PowerShell 7 tự đổi JSON ISO thành DateTime:** phép kiểm tra deadline mất timezone/millisecond. `ConvertFrom-Json -DateKind String` giữ exact clock; lưu RED/GREEN cùng budget gốc. Không tăng timeout/deadline.
3. **SQL timestamp không timezone bị hiểu theo +07 của Windows:** API expiry có `Z`; disposable Prisma SQL xuất timestamp naive UTC. Old parser tạo TTL **28.800.000 ms**, đúng phải **3.600.000 ms**. Đây là sai oracle/producer của test, chưa phải lỗi sản phẩm.

UTC decoder mới: old `Date.parse` counterfactual tại Bangkok **exit 1, 3 FAIL/9 PASS**; bản mới tại Bangkok và UTC mỗi lượt **exit 0, 12 PASS/0 skip**. Scoped decoder coverage 100% line/branch/function, scoped lint/complexity exit 0. Các file r24 và raw checkpoint giữ nguyên.

Đã tạo **producer/oracle r24c mới**, local-only, không sửa production: decoder riêng SQL naive UTC và API ISO `Z`; preflight đọc `information_schema` và `TIMEZONE`, chỉ chấp nhận hai column `timestamp without time zone` trong disposable Prisma database UTC. Oracle tự tính SQL TTL và đối chiếu với producer. Từ chối schema `TIMESTAMPTZ` hoặc timezone khác; không áp parser naive lên cloud schema, Redis hoặc log tùy ý. **Chưa wire vào một fresh provider contract, chưa chạy provider bằng r24c**, không claim bug live đã retest.

Final local suite **65 PASS/0 FAIL/0 skip, exit 0**, bao gồm synthetic oracle controls; TypeScript `--noEmit` của producer r24c và parser runner r24b exit 0. [Validation final](<D:/My Playground/PawMate/output-evidence/security/day137/d137-local-corrections-20261006-r24c-final/validation.json>) ghi commands/stdout/stderr/hash. Đây không phải full backend regression hoặc provider acceptance.

## Cleanup và tính toàn vẹn

- Năm exact Auth ID tạo bởi lượt này: DELETE 200 rồi GET 404 từng ID, remaining 0. Không tạo object ảnh; chỉ có một signed upload ticket. Không có upload/derivative PUT/POST.
- SQL 28 bảng và Redis còn 0 fixture/key. Sáu cleanup flags true. Fresh local readback `09:48:55.1227203Z`: ports 55449/56389 trống, owned PIDs và active writers trống, data directory không còn.
- Rehash 1107 protected source files khớp fingerprint `a4e523ba131b824ef6ae1a2619e13b677acc847ec6a2e7330273ad813959731a`. Production/router/flags/lockfile và gate D136/R23/R24 không sửa.
- Partial finalizer **exit 0** chứng minh cleanup/provenance, nhưng acceptance riêng là **FAIL_INCOMPLETE_NATIVE_PROVIDER_PACKET**. 100 artifacts freeze/second hash read tại `09:49:02.569Z`, trước deadline. Secret scan không thấy raw JWT/token/service key theo pattern; evidence chỉ có email fixture `@pawmate.test`. Không claim comprehensive PII audit hoặc metadata diff cloud trước/sau.

Review độc lập `/root/r24_partial_closure_review`, cùng model/fresh initial context, phát hiện hai P2 trong partial cleanup validator: Windows path normalization và cleanup IDs chưa bind checkpoint gốc. Cả hai được sửa trong harness với RED/GREEN và focused report ghi RESOLVED. [Initial review](<D:/My Playground/PawMate/output-evidence/security/day137/d137-partial-closure-review-20261006-r24c/review.md>) và [focused follow-up](<D:/My Playground/PawMate/output-evidence/security/day137/d137-partial-closure-review-20261006-r24c/review-followup.md>) giữ nguyên. Worker bị lỗi auth 401 khi gửi final handoff; report đã tồn tại nhưng final independent stability step ghi pending. Root đã xác minh current reviewed hashes và thực thi partial closure; không gọi đây là full Day/security independent sign-off hoặc independent end-to-end closure certification.

## Gate chất lượng được đo thêm

Production backend `src/**/*.ts`, 69 files, ESLint hiện có 8.57.1 + CLI complexity≤10, không sửa config/source: **exit 1, 35 violations trong 15 files**, max 62 ở `buildApp`; không có lỗi lint khác. Source/config/tool inputs trước/sau khớp. [Measurement](<D:/My Playground/PawMate/output-evidence/security/day137/d137-quality-measurement-20261006-r24c/measurement.json>) là bằng chứng gate complexity **FAIL**, không còn để UNVERIFIED.

R13 full regression/build/lint/audit evidence được giữ, không nói đã chạy lại: 468 PASS + 10 conditional skip; bốn DB suites riêng 10 PASS/0 skip. Coverage lines 83.45%, statements 83.42%, functions 88.2%, branches 69.13%. Generic Vault ≥80 và branch-policy disposition chưa đủ để claim tất cả mandatory gates PASS; CI mới không chạy. LSP không installed, không nâng toolchain hoặc cài global package.

## Blockers còn thực sự mở

1. Hoàn thiện/wire và review producer/oracle/runner/closer r24c trên contract mới; cần fresh bounded provider campaign để đủ 15 native baselines. Không mở lại clock/fixtures R24 đã đóng.
2. Năm photo R23 cần fresh compliant execution/closure; lịch sử native proof không xóa vi phạm deadline.
3. Full 59 resource-state/field/effect/privacy obligations, current private public-path bypass, early-security sign-off và delta checklist còn thiếu acceptance. Chín native state journeys R22 và catalog recipe bindings không thay thế 59/59 state acceptance.
4. Complexity gate FAIL cần scoped production deviation/rollback/regression hoặc disposition đúng authority; không refactor production âm thầm trong test lane. Coverage-policy và full acceptance review còn mở.

Thứ tự giữ **D137 → D113–126 → D138–147**; D138 yêu cầu thêm D126 PASS. Không mở Day mới. Đây là kết quả thực thi có dừng đúng envelope, không phải đề xuất giảm tiêu chí hoặc một kế hoạch nghiên cứu driver từ đầu.

## Raw anchors

- [Packet thật](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-20261006-r24/state-results.json>), [owner failure checkpoint](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-20261006-r24/D137-C053-owner_adopter-baseline-checkpoint.json>).
- [Partial disposition](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/partial-disposition.json>), [acceptance FAIL](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/partial-acceptance-validation.json>), [cleanup validation](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/partial-cleanup-validation.json>), [freeze](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/partial-freeze-validation.json>).
- [UTC RED/GREEN](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-timestamp-20261006-r24c/validation.json>), [final local checks](<D:/My Playground/PawMate/output-evidence/security/day137/d137-local-corrections-20261006-r24c-final/validation.json>).

## Rule retrospective

Candidate rule: timestamp của independent SQL oracle phải bind loại column và timezone trước provider traffic. Why: host parser và JSON date coercion tạo false failure tốn campaign. Proposed rule: preflight schema/timezone, dùng decoder theo nguồn, regression cùng raw timestamp ở UTC/+07. Trigger/scope: harness Day137; Verification: red parser cũ/green decoder, reject TIMESTAMPTZ/missing context; Cost/risk: local-only; Duplicate check: cụ thể hóa native-oracle/counterfactual rule hiện có bằng test, chưa lưu permanent rule.
