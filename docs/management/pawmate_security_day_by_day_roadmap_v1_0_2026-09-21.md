# PawMate — Roadmap bảo mật toàn App, Day 130–147

**Phiên bản:** 1.0 — 21/09/2026.  
**Execution hiện hành12/10 R34:** D137 **PASS**:325/325canonical,59/59state; freshprivate13/13,provider15/photo5 source-equivalent reuse;604backend/10mandatoryDB/0skip,18validator tests; exact-owned cleanup và final fresh-context review NO_MATERIAL_FINDINGS. Gate [R34](<D:/My Playground/PawMate/docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json>), [report](<D:/My Playground/PawMate/docs/qa/security/day137/DAY137_CONTINUATION_20261012_R34.md>), [delta checklist D113–126](<D:/My Playground/PawMate/docs/security/DAY137_SECURITY_DELTA_CHECKLIST_D113_D126_20261012.md>). Các execution notes R33/R29/R24 dưới đây giữ lịch sử, không đại diện hiện trạng. Không mở Day mới; kế tiếp theo roadmap làD113–126, D138 vẫn cầnD126PASS. Scoped devModerate disposition không phải release approval.
**Execution hiện hành12/10 R33:** D137 **BLOCKED — PRODUCT_DEFECT**, không còn chưa-run native hoặc old notifications cleanup blocker. Native5 đã chạy33journeys:32rawPASS/1FAIL; PRIVATE_MEDIA:cleaned trả503 thay404 do Storage HTTP400/semantic404 bị phân loại sai. Cloud91/91 hết; production chưa sửa theo allowlist. Local data cleanup addendumPASS/149outsidefiles unchanged/cloud0; original outer cleanupFAIL retained, remote absence coordinator-reconciled từ normal exact readbacks. Final independent review bị usage limit/INCONCLUSIVE. Worklist325canonical/59state chưa final acceptance; positive validator/signoff chưa đóng. [Báo cáo hiện hànhR33](<D:/My Playground/PawMate/docs/qa/security/day137/DAY137_CONTINUATION_20261012_R33.md>). Cần deviation product hẹp và envelope private-only mới, không retry toàn campaign/ngầm reset. D113/138 chưa mở; thứ tự/entry criteria không đổi.  
**Execution hiện hành 08/10 R29:** D137 **BLOCKED/IN_PROGRESS**; source7 validated300/325canonical và50/59state, pending scoped review. Shared guard/transport43test và private producer12test đãPASS; local combined private13case/21API/30syntheticSDK, SQL/Redis thật và fresh-owned cleanupPASS,0cloud/external. Không promote local proof. Quality backend598PASS/62suite/0skip và15-file independent quality review giữ nguyên. Còn25nativecanonical,9state, provider/photo parent integration, exact authority/review/signoff và old notifications2 cleanup. Xem [R29 hiện hành](<D:/My Playground/PawMate/docs/qa/security/day137/DAY137_CONTINUATION_20261008_R29.md>). Thứ tự/entry criteria giữ nguyên: D137→D113–126→D138–147; D138 cầnD126PASS. R28 và các sốR24C dưới đây là lịch sử, không phải trạng thái mới nhất.  
**Trạng thái khi tạo kế hoạch 21/09:** PLANNED_NOT_STARTED; không đại diện execution hiện tại. **Cập nhật 06/10 R24C:** D136 gate PASS giữ nguyên; D137 BLOCKED/IN_PROGRESS, 305/325 explicit canonical bindings, còn20. Authorized provider R24 đã chạy:6PASS/1TEST_DEFECT/8NOT_RUN trên15case,34cloud+16local API; exact-owned cleanup và100artifact freeze hoàn tất trước deadline, không promote. UTC harness mới local65PASS/typecheck0, chưa provider retest. Complexity gate đo thật FAIL35hàm/15files. R23photo5 vẫn staged do closure muộn; full59state/field/privacy/sign-off và quality disposition còn mở. Không nhầm với315status-only lịch sử. Chưa mở D113/138. Xem [progress mới nhất](<D:/My Playground/PawMate/docs/qa/security/day137/DAY137_CONTINUATION_20261006_R24C.md>); không thay đổi thứ tự hoặc tiêu chí PASS.  
**Roadmap cha:** [v0.33/v0.34, Day 79–129](<D:/My Playground/PawMate/docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md>).  
**Cơ sở:** [review bảo mật hiện trạng](<D:/My Playground/PawMate/docs/security/PAWMATE_APP_SECURITY_REVIEW_20260921.md>), [inventory Day 1–129](<D:/My Playground/PawMate/docs/security/PAWMATE_DAY_INVENTORY_20260921.md>), [gate D112](<D:/My Playground/PawMate/docs/management/gates/D112-EXIT-20260921.json>). Bản này thay thế vai trò kế hoạch hiện hành của bản PROPOSED, không xóa lịch sử đánh giá.

## 1. Mục tiêu, ưu tiên và lịch thực thi

Khép khoảng trống bảo mật của chức năng **đang có**: tài khoản/phiên, Pet/Health, Vet/review, Rescue/GPS, Adoption/request/chat, preferences, DB/Redis/Storage, mobile, CI và vận hành. Day chức năng đã PASS không đồng nghĩa App đã được nghiệm thu bảo mật toàn diện. Các finding SEC-01…09 là kết luận source/coverage trong review; chưa phải bằng chứng khai thác production.

Thứ tự thực thi đã đưa vào roadmap:

`D112 → D130–137 → D113–126 → D138–147 → D127 → D128 → D129`

- D130–137 xử lý rủi ro hiện hữu trước, đặc biệt media chat private, cấu hình production và kiểm soát truy cập.
- D113–126 giữ nguyên scope UI/chức năng/cross-platform cũ. D113 nhận thêm entry D137; không tái sử dụng số Day.
- D138 bắt đầu sau D137 và D126, kiểm tra lại delta tích hợp rồi harden artifact gần release.
- D127 nhận thêm entry D147. D128–129 phải tái xác minh security proof bị tác động bởi mọi sửa đổi sau D147.
- Không nhảy qua Day đang PARTIAL/BLOCKED. Kế hoạch không cấp quyền tự triển khai staging/production, xoay key, gửi email thật, sửa dữ liệu người dùng hoặc upload evidence thô.

| Day | Loại / kết quả chính | Entry bổ sung | Chủ trì | Ngày công dự trù |
|---:|---|---|---|---:|
| 130 | CONTRACT — inventory, threat model, acceptance contract | D112 | Lead + QA + PO | 1 |
| 131 | IMPLEMENT — config/secret/JWT fail-closed | D130 | Backend | 1–2 |
| 132 | IMPLEMENT — private chat media và migration | D131 | Backend + Storage | 2–3 |
| 133 | IMPLEMENT — session/quota/abuse | D132 | Backend + Flutter auth | 1–2 |
| 134 | TEST — auth/quota/media | D133 | QA security | 1 |
| 135 | IMPLEMENT — authorization/validation toàn API | D134 | Backend | 2–3 |
| 136 | IMPLEMENT — DB/RLS/least privilege | D135 | DB + Backend | 1–2 |
| 137 | TEST — cross-role API + persistence | D136 | QA | 1 |
| 138 | IMPLEMENT — media pipeline chung | D137 + D126 | Backend + Flutter media | 1–2 |
| 139 | IMPLEMENT — mobile data/backup/draft | D138 | Flutter/platform | 1–2 |
| 140 | IMPLEMENT — privacy lifecycle/retention | D139 + policy duyệt | PO + Backend/Flutter | 1–2 |
| 141 | TEST — mobile/upload/privacy Android+iOS | D140 | QA mobile | 1–2 |
| 142 | IMPLEMENT — security CI/supply chain | D141 | DevOps | 1–2 |
| 143 | IMPLEMENT — runtime/TLS/logging/operations | D142 + staging scope | DevOps | 1–2 |
| 144 | IMPLEMENT — signed Android/iOS release hardening | D143 | Flutter/platform | 1–2 |
| 145 | TEST — integrated security/pentest staging | D144 | QA/security reviewer | 2 |
| 146 | TEST — rotation/restore/incident drill | D145 | DevOps + QA | 1–2 |
| 147 | TEST/GATE — final security regression/sign-off | D146 | Lead + QA + PO | 1 |

Tổng dự trù **21–34 ngày công**, không phải cam kết 18 ngày lịch. Đây là ước lượng chi tiết thay cho 18–25 ngày công sơ bộ: đã tách thêm migration media, iOS, kiểm tra DB thật và restore drill. Chưa tính chờ quyền/môi trường, migration dữ liệu người thật hoặc xây mới account deletion/export. Re-estimate sau D130; không tăng scope âm thầm để vừa lịch.

## 2. Hợp đồng thực thi chung

### 2.1 Entry và quyết định phải khóa

| ID quyết định | Nội dung cần chốt | Owner / hạn chót | Nếu chưa có |
|---|---|---|---|
| DEC-01 | Staging/local targets, DB/Redis/Storage disposable, account fixture, quyền đọc deployment metadata; có dữ liệu thật hay không | Lead + operator, trước D130 exit | D130 BLOCKED nếu không xác định được môi trường nghiệm thu; không dò/scan production |
| DEC-02 | Data classification: public/private media, participant/revoke, tuổi thọ link; xử lý object chat cũ | PO + security owner, trước D132 entry | Chỉ inventory local, chưa migration/cấp link theo policy suy đoán |
| DEC-03 | Access/refresh TTL, rotation overlap, quota từng action, trusted proxy, provider cost cap | Backend + operator + PO, trước D131/D133 tương ứng | Khóa giá trị trong contract trước test; không chọn ngưỡng sau khi thấy actual |
| DEC-04 | Retention GPS/chat/request/log/backup; quyền xóa/xuất, shared resources, consent và support SLA | PO/privacy owner, trước D140 entry | D140 BLOCKED; account deletion/export mới cần scope/deviation riêng trước code |
| DEC-05 | Mac, iOS signing/test devices, Android thiết bị/artifact, platform support | Platform owner, xác nhận tại D130; sẵn trước D141 | Không tính Android proof thành iOS PASS; ưu tiên chuẩn bị sớm |
| DEC-06 | Staging deployment/incident target, RTO/RPO, alert test channel, credentials/rotation rollback | Operator, trước D143/D146 | Không tự thay secrets, firewall, IAM hoặc tài khoản bên ngoài |
| DEC-07 | Release-blocking severities, risk acceptance owner/expiry và tên người review | Lead + PO, tại D130 | Không tự hạ mức finding hoặc ghi thay chữ ký |

Mỗi Day chỉ mở khi dependency PASS còn hợp lệ, owner nhận việc, allowlist/rollback/fixture/expected đã khóa. Baseline gồm HEAD **và dirty-content fingerprint**, lockfiles, build/deployment IDs; tuyệt đối không reset dirty worktree để tạo baseline đẹp.

### 2.2 Test, sửa lỗi và chống lặp vô hạn

- 90 task ID và 72 **nhóm kiểm chứng** dưới đây là scope hoạch định; không phải denominator testcase đã chạy. D130 tạo case cụ thể từ route × role × state × platform/control; ghi rõ số case, data và oracle trước execution.
- IMPLEMENT Day vẫn phải có unit/contract/regression. Sáu TEST Day là D134, D137, D141, D145, D146, D147; không dùng mock-only hoặc scanner-only để ký gate hệ thống.
- TEST Day không mặc nhiên cho sửa production. Product defect: giữ first failure, ghi và duyệt `<Day>-deviation` trong ledger, sửa/retest trong cùng Day nếu được phép; nếu chưa có quyền thì BLOCKED. Không đẩy lỗi sang Day sau để vượt entry gate.
- Bug fix phải có counterfactual RED trên pre-fix hoặc controlled mutation rồi GREEN, đúng bug và cùng test. Redaction/validator cũng cần positive fixture hợp lệ và negative fixture; không tính bộ test luôn fail là validator tốt.
- Một correction có căn cứ cho mỗi failure class harness/environment. Lặp cùng lỗi thì dừng nhánh, lưu reproduction/owner/next action; không đổi driver/framework liên tục hoặc mở lại Day103 canary tổng quát.
- Mỗi lượt attack/load/worker test phải khóa target, tổng request/bytes, concurrency, thời gian, provider cost và cleanup. D130 ghi số cụ thể trước chạy; không có quota phê duyệt thì dùng isolated/local fixture, không gọi provider trả phí.
- `SKIP`, `NOT_RUN`, `INCONCLUSIVE`, `REVIEW_REQUIRED` không được tính PASS. Những conditional skip D112 vẫn cần fresh same-build proof ở Day phù hợp.
- Mọi P0/P1 hoặc security Critical/High trong scope phải đóng trước PASS; Medium/Low chỉ có thể chấp nhận nếu contract cho phép, có owner, lý do, expiry, compensating control và approver. Missing mandatory proof không thể chuyển thành risk acceptance.

### 2.3 Deliverable chung và cleanup

Khi mở từng Day, tạo mới (đường dẫn sau là quy ước tương lai, chưa phải artifact đã có):

- `docs/qa/security/day<N>/DAY<N>_ENTRY_CONTRACT.md`: scope/allowlist/dependency/fixtures/commands/expected/owners.
- `docs/qa/security/day<N>/DAY<N>_SECURITY_REPORT.md`: actual, first-failure, fixes, skips, risk, review.
- `output-evidence/security/day-<N>/<run-id>/`: raw stdout/stderr, exit codes, API/DB/Storage/device proof, snapshots, red/green, manifest.
- `docs/management/gates/D<N>-SECURITY-EXIT-<YYYYMMDD>.json`: chỉ tạo lúc đóng execution, không tạo PASS giả từ tài liệu này.
- Ledger entry/exit và knowledge checkpoint. Không ghi đè gate lịch sử.

Mỗi case có: control/feature/route, role, precondition, fixture, expected/actual, command, environment, timestamp, source/build fingerprint, evidence/hash/bytes, verdict, executor/reviewer. Test bị từ chối phải xác minh **không có side effect** trong DB/outbox/storage, không chỉ thấy HTTP 403.

Tách acceptance validator khỏi integrity/cleanup validator. Dừng writers → kiểm tra file ổn định → hash → scan secret/PII → validate. Chỉ xóa fixture/process thuộc run; restore rồi đọc lại system settings/permissions/network; secret ban đầu không được in hoặc đưa vào manifest. Không có thiết bị/môi trường để kiểm tra lại thì cleanup chưa PASS. Production data hoặc backup restore là lane quyền riêng, không dùng broad delete/reset.

## 3. Kế hoạch từng Day

### Day 130 — Khóa contract bảo mật và mô hình rủi ro

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D112 PASS được rehash; yêu cầu mở execution riêng; DEC-01/05/07 có owner.  
**Owner:** Tech lead chịu trách nhiệm, QA lập test inventory, PO quyết định privacy.  
**Phạm vi/source:** router/controller/service live, Prisma schema/migrations, worker, feature flags, mobile storage/network, CI; dùng review SEC-01…09 làm seed, không coi đó là toàn bộ denominator.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D130-T01 | Chụp HEAD/dirty hashes/lockfiles/toolchain; đối soát D112 và các conditional skip, bucket/deployment metadata được cấp quyền | Baseline và inventory phân biệt implemented/enabled/deployed/proven, không in secret |
| D130-T02 | Liệt kê từng HTTP method/route, worker/event, table/view/RPC/bucket, external fetch/intent và dữ liệu trên thiết bị | Mỗi surface có owner, loại dữ liệu, trust boundary, feature flag và nơi kiểm chứng |
| D130-T03 | Vẽ luồng credential, chat/media, exact GPS; threat model theo entrypoint, attacker, abuse path, hậu quả và control hiện có | Risk register liên kết SEC finding → tài sản → mitigation Day; giả định chưa xác minh được gắn nhãn |
| D130-T04 | Khóa applicability ASVS 5.0.0/MASVS/API Top10; role matrix anon/A/B/shelterA/shelterB/worker; quyết định DEC và quota test | Requirement/control matrix có rationale cho N/A, không tuyên bố chứng nhận OWASP |
| D130-T05 | Thiết kế fixture/public tọa độ, per-case oracle, mutation/rollback, số case và môi trường; thử kết nối chỉ đọc được cấp quyền | Case manifest v1, staging readiness, phân công người thực thi/review và lịch giữ iOS |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D130-V01 | Coverage route/model/storage/worker inventory | So hai nguồn độc lập router/schema với matrix; bỏ một route nhạy cảm trong fixture phải bị validator từ chối |
| D130-V02 | Role/environment isolation | Fixture A/B có identity khác, test DB/bucket khác production; canary read/write chỉ trên disposable fixture nếu được cấp quyền |
| D130-V03 | Baseline và secret-safe evidence | Hash ổn định; secret canary bị redactor chặn, artifact sạch vẫn được chấp nhận |
| D130-V04 | Dependency/owner/readiness | Không chu trình; D137 trước D113, D147 trước D127; mọi mandatory proof có nơi chạy và người chịu trách nhiệm |

**Output riêng:** security surface/control/test matrices, threat model, decision register, environment/role inventory, risk register có severity rationale.  
**PASS:** không còn surface nhạy cảm hoặc acceptance owner chưa xác định; fixtures/quota/cleanup và quyết định cần ngay đã chốt; quyết định đến sau có owner/deadline, không giả hoàn tất.  
**Rollback/stop:** docs/evidence only; không đổi runtime. Môi trường mơ hồ, production URL bị trộn hoặc cần credential mới thì dừng preflight và giữ đúng phần chưa xác minh.

### Day 131 — Production config, secret và JWT fail-closed

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D130 PASS; DEC-03 token/config được duyệt; có local production-mode fixture.  
**Owner:** Backend; operator review deployment compatibility.  
**Phạm vi/source:** `backend/src/config/env.ts`, `backend/src/app.ts`, auth service/session store, `supabase-auth-gateway.ts`, OAuth verifier; tests auth hiện có. Không rotate secret production.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D131-T01 | Viết RED cho missing DB/Redis/adapters, weak/dev/equal secrets, sai token type/issuer/audience; ghi contract startup/readiness | Tái hiện fail-open hiện hữu bằng fixture, không suy đoán lỗ hổng từ tên config |
| D131-T02 | Validate config theo môi trường và feature enabled; production không fallback in-memory/dev; tách startup validation khỏi dependency readiness | Invalid config dừng trước phục vụ traffic; dependency outage có trạng thái không-ready và recovery |
| D131-T03 | Chốt key separation, thuật toán allowlist, issuer/audience/type/expiry/skew; rotation/version và compatibility window | Token access không dùng làm refresh; lịch rollout/revoke cụ thể, không tự kéo dài TTL |
| D131-T04 | Giữ guard email auto-verify đã có; kiểm tra OAuth enabled và nonce/state/audience/link identity theo provider contract | Không regression auth hoặc tự mở provider/flow chưa enabled |
| D131-T05 | GREEN + auth/config regression; thử hai instance với key version fixture, redact lỗi config | Migration note, rollback, readiness proof và không lộ secret trong startup log |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D131-V01 | Missing/weak/equal secret; missing DB/Redis production | Process fail có mã lỗi an toàn, port không phục vụ thành công; valid fixture boot được |
| D131-V02 | Tampered/expired/wrong algorithm/issuer/audience/type token | Request bị từ chối đúng contract; valid token cùng scope qua; không tạo session/draft |
| D131-V03 | Rotation overlap/retired key, Redis/DB mất rồi phục hồi | Hai instance đồng thuận validity; retired key bị reject sau window; không fallback sang session giả |
| D131-V04 | Verify/OAuth/provider failure | Production không auto-verify; credential/key canary không hiện ở response/log; account-link không nhập nhằng |

**Output riêng:** config/token contract, red/green, key-version rollout/rollback design, production-mode readiness matrix.  
**PASS:** invalid production config fail-closed; valid mode/auth hoạt động; regressions và secret scan đạt, no config/account bypass.  
**Rollback/stop:** phục hồi đúng code/config fixture theo baseline, không khôi phục key đã bị compromise trên live. Nếu cần thay deployment key/contract ngoài scope, ghi deviation và quyền riêng trước hành động.

### Day 132 — Chat media private và xử lý public URL cũ

**Trạng thái:** PASS ngày 2026-09-25 trong phạm vi synthetic live đã duyệt; exit gate `docs/management/gates/D132-SECURITY-EXIT-20260925.json`. D133 mới đủ điều kiện kiểm tra entry, chưa bắt đầu.  
**Entry:** D131 PASS; DEC-02 chốt audience/revocation/link lifetime và có inventory staging.  
**Owner:** Backend + Storage; PO xác nhận privacy treatment.  
**Phạm vi/source:** `rescue-media-service.ts`, `rescue-media-storage.ts`, chat persistence/repository và media consumer; SEC-01. Không chuyển tất cả ảnh public của App thành private.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D132-T01 | RED adoption_chat qua public object GET; lập purpose→parent→owner→audience matrix; tách upload/read capability | Fixture lộ qua direct URL tái hiện được dù chat API đã có participant check |
| D132-T02 | Private storage path/policy cho chat; authorize trước upload/complete/read; server cấp signed URL ngắn hoặc proxy có auth | Outsider không list/read/complete bằng đổi object/purpose/parent; public pet/rescue giữ contract |
| D132-T03 | Chọn revocation semantics, cache headers, URL refresh và error UX theo DEC-02 | Signed URL là bearer đến hết TTL; nếu cần revoke tức thời chọn authenticated proxy, không hứa điều storage không bảo đảm |
| D132-T04 | Dry-run migration fixture: copy/verify bytes, update reference, loại public object cũ, xử lý cache/CDN/orphan/ticket | Mapping/hash/count trước-sau, cửa sổ tiếp xúc và giới hạn cache bên ngoài được ghi rõ; không migration user thật |
| D132-T05 | GREEN cross-account/read/expiry + image consumer regression; rehearse rollback chỉ tới private/quarantine | Không đưa media nhạy cảm về public khi rollback; ảnh public hợp lệ không bị hỏng |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D132-V01 | Participant A/B và outsider đọc cùng media | API + object GET + bucket list: allowed nhận đúng bytes, outsider không nhận bytes nhạy cảm |
| D132-V02 | Signed link expire/revoke hoặc proxy membership | Không cấp link mới sau revoke; link cũ hết trong cửa sổ đã duyệt, hoặc proxy reject ngay; kiểm tra không dùng cache nhầm |
| D132-V03 | Upload/complete replay, purpose/parent/owner swap | Không tạo object/reference trái quyền; retry hợp lệ idempotent; rejected request không side effect |
| D132-V04 | Migration/rollback/cache + public imagery | Old public path staging không đọc được sau cutover; count/hash khớp; UI ảnh public còn tải; rollback không tái public hóa |

**Output riêng:** media access contract, migration dry-run report/object mapping, cache/revocation limitation, regression và rollout checklist.  
**PASS:** fixture private không còn public path truy cập được; toàn bộ download/upload/participant oracle đạt và link/cache behavior đúng contract. File đã bị người khác tải trước đó không thể thu hồi, phải báo residual exposure nếu live inventory xác nhận.  
**Rollback/stop:** không xóa object live, không blanket bucket flip; staging rollback giữ privacy. Nếu có dữ liệu thật/public exposure đang diễn ra, báo containment owner ngay, chỉ thực hiện live containment với target/quyền riêng.

### Day 133 — Session lifecycle, quota và chống lạm dụng

**Trạng thái:** PASS ngày 2026-09-28; exit gate `docs/management/gates/D133-SECURITY-EXIT-20260928.json`. Preflight BLOCKED được giữ làm lịch sử; quota/cost/request envelope đã khóa trước RED/GREEN trong `docs/qa/security/day133/DAY133_DEC03_QUOTA_REQUEST_CONTRACT.md`.  
**Entry:** D132 PASS; DEC-03 quota/token/proxy và request envelope đã khóa.  
**Owner:** Backend chủ trì, Flutter auth xử lý UX tương thích.  
**Phạm vi/source:** auth/session services, Redis adapter, auth/mobile interceptor, route policies review/report/upload/chat/request/map. Reuse login lockout hiện có, không tạo hệ thống đăng nhập mới.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D133-T01 | RED session replay/concurrent refresh/quota gap; đo side effect gửi email/upload/worker | Quota table có account/IP/action/bytes/concurrency/window và fail policy |
| D133-T02 | Atomic refresh rotation/reuse detection, logout/revoke multi-device/multi-instance, interrupted refresh handling | Không revive session cũ; lựa chọn concurrent refresh hợp lệ theo contract, không tự khóa user vô lý |
| D133-T03 | Distributed action limiter, trusted proxy, request timeout/body bounds, provider budget guard | 429 + Retry-After/recovery nhất quán; spoof forwarded header không tạo danh tính quota mới |
| D133-T04 | Chống enumeration và lockout DoS; retry/backoff mobile có bound; telemetry không chứa credentials | Error/status/timing theo contract; thao tác hợp lệ và accessibility không bị phá |
| D133-T05 | GREEN hai API instances/Redis; outage/recovery, quota boundary và full auth regression | Có independent counters/session store oracle; không chỉ test limiter bằng mock clock |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D133-V01 | Refresh race/reuse/logout/token late response | Token/session cũ reject trên cả hai instance; current account không nhận late response owner trước |
| D133-V02 | Quota N−1/N/N+1 và reset window | Side effect count không vượt cap, 429 có retry contract; khi reset có phục hồi, không retry storm |
| D133-V03 | IP/header spoof, account rotation, concurrent bytes | Server identity đúng trusted proxy; aggregate quota/bytes vẫn bound; không account-lockout DoS đơn giản |
| D133-V04 | Redis/provider outage và enumeration | Fail behavior đúng theo action đã duyệt, không fallback unlimited; response/log không tiết lộ account state nhạy cảm |

**Output riêng:** action quota matrix, session state machine, concurrency proofs, UX/status compatibility notes.  
**PASS:** server thực sự chặn abuse trong envelope, session revocation nhất quán; valid auth flows còn hoạt động; không tăng provider side effect vượt quota.  
**Rollback/stop:** chỉ reset key namespace/fixture của run; không `FLUSHALL`, không load production. Quota tuning không được đổi expected sau failure để lấy xanh.

### Day 134 — TEST: Auth, abuse và media-access end-to-end

**Trạng thái:** PASS ngày 2026-09-28; exit gate `docs/management/gates/D134-SECURITY-EXIT-20260928.json`.  
**Entry:** D133 PASS; final source D131–133 được freeze; accounts/DB/Redis/Storage fixture sẵn.  
**Owner:** QA security; review độc lập với người implement nếu có nguồn lực.  
**Phạm vi/source:** black-box HTTP/Storage/session store và mobile auth integration; không sửa production trong test lane mặc định.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D134-T01 | Map từng D131–133 control vào executable case; hash build/config redacted, khai báo reset từng case | Không gộp nhiều control thành một PASS tổng không có oracle |
| D134-T02 | Production-mode startup + token/rotation/refresh/revoke matrix, kể cả restart hai instance | Request/response, session readback và process readiness chứng minh behavior thật |
| D134-T03 | Quota/abuse boundary và media unauthorized direct GET/replay/expiry/migration | Side effects + object bytes/count được kiểm tra độc lập |
| D134-T04 | Chạy fresh logout live-backend test conditional; valid user journey và error recovery trên mobile | Skip bị fail acceptance; test account là fixture, backend đúng build |
| D134-T05 | Review first-failure, secret scan, cleanup; nếu defect thì đề xuất deviation rồi retest cùng Day | Acceptance và integrity/cleanup riêng, không chuyển D135 khi còn required failure |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D134-V01 | Auth success/failure/tamper/replay matrix | Mỗi variant đúng status/body + session side effect; invalid token positive reject control tồn tại |
| D134-V02 | Logout thực qua backend và hai client | Refresh/access bị revoke đúng scope; request sau logout không đọc/ghi; lượt conditional thực sự executed |
| D134-V03 | Distributed quota và private media external path | N+1 không gây side effect, outsider/object URL không đọc private; valid participant và public image vẫn qua |
| D134-V04 | Evidence/cleanup validator | Thiếu case/hash sai/only mock/skip phải fail; fixture hợp lệ PASS; không còn account/object/process của run ngoài retention evidence |

**Output riêng:** auth-abuse-media acceptance pack, fresh conditional-test proof, closed/open defect register.  
**PASS:** mọi applicable D131–133 case đạt trên build cuối, no P0/P1/Critical/High; không skip logout/DB/storage oracle; cleanup có readback.  
**Rollback/stop:** không sửa production trừ deviation được duyệt. Giữ first failure; chỉ cleanup run namespace, không xóa evidence lỗi.

### Day 135 — Authorization và input/output validation toàn API

**Trạng thái:** PASS ngày 2026-09-28; exit gate `D135-SECURITY-EXIT-20260928` và exit validator đều PASS.  
**Entry:** D134 PASS; route/role/field/state matrix D130 còn khớp code.  
**Owner:** Backend; QA sở hữu negative matrix.  
**Phạm vi/source:** features/services auth, pet, health/reminder/notification, vet/review/report, rescue, adoption/request/chat, preferences; router flags; mọi API method live, không chỉ màn UI nhìn thấy.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D135-T01 | Audit mỗi method/path: auth/role/owner/resource-state/body/query/response field; viết RED cho gap có thật | Matrix không bỏ worker/internal exposed route; schema contract/compatibility rõ |
| D135-T02 | Server enforce owner/participant/shelter permissions; deny caller-supplied role/owner/status/verified fields | BOLA/IDOR và mass assignment bị chặn trước write/side effect |
| D135-T03 | Bound list/cursor/search/body arrays/strings, raw query/RPC inputs; DTO allowlist và safe error | Input trái contract bị reject, internal/PII fields không leak qua response/error |
| D135-T04 | Resource state/race/idempotency; backend feature flag-off; kiểm kê server fetch và external intents | User khác không tái sử dụng idempotency key; disabled API không chỉ ẩn ở Flutter; SSRF tests chỉ cho actual fetch surface |
| D135-T05 | GREEN theo từng route/role, contract regression mobile/backend; diff deny/allow để phát hiện overblocking | Valid feature flows còn qua; no new API/role tự phát sinh |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D135-V01 | A/B/anon/shelter/worker đổi resource ID trên read/write/delete | Authorized đúng dữ liệu, outsider bị deny; DB/outbox/storage trước-sau không đổi khi reject |
| D135-V02 | Owner/role/status injection, overlong/malformed query/cursor/body | Allowlist reject hoặc ignore theo contract đã khóa; không escalation, no unbounded query |
| D135-V03 | Closed/deleted resource, concurrent update/replay và flag-off | Atomic outcome đúng state machine; không double publish/request/message side effects |
| D135-V04 | Response/error fields và server fetch nếu có | Exact GPS/token/private contact không lộ sai role; SSRF private-IP/redirect rejected khi applicable; valid provider vẫn dùng được |

**Output riêng:** complete endpoint authorization/validation matrix, DTO field inventory, negative tests + red/green, API compatibility report.  
**PASS:** mọi route có allow/deny/state coverage và server oracle; no cross-user read/write/field leak; positive business flows không regress.  
**Rollback/stop:** rollback code theo từng policy, không nới quyền để xử lý test fail. Quyền sản phẩm còn mơ hồ phải chốt với PO trước thay API/business behavior.

### Day 136 — Database, RLS/Storage và quyền tối thiểu

**Trạng thái:** PASS từ 2026-10-01. Gate `D136-SECURITY-EXIT-20261001.json` (SHA-256 `370e19c1340141013392ec002609d7685db1f76042bf740a7b8c2d9c31e9dd30`): cloud672/672, global future-function default đã sửa, acceptance23/23, cleanup7/7 và freeze287 artifact PASS. Existing grants/function/RLS/Storage không đổi; D137 đủ điều kiện entry check, chưa bắt đầu. Deployed runtime/Redis credential/TLS proof vẫn thuộc D143.  
**Entry:** D135 PASS; disposable PostgreSQL/Storage có role fixture; quyền staging migration riêng đã xác nhận.  
**Owner:** DB/Backend; operator review grants và rollback.  
**Phạm vi/source:** Prisma schema/migrations, existing Day34/36/50/51/59 grants/RLS, runtime session/outbox/idempotency/reminder worker, Storage policies. Source SQL không chứng minh cloud đã áp dụng.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D136-T01 | Export metadata tables/views/functions/sequences/grants/RLS/buckets từ target được duyệt; so migration source | Drift và owner rõ; không export row người dùng hoặc service key |
| D136-T02 | Tách migration/admin/runtime/worker roles; kiểm tra schema exposure, SECURITY DEFINER/search_path và bypass RLS | Privilege matrix chứng minh quyền thực thi cần thiết, không chỉ tên role |
| D136-T03 | Migration least-privilege/RLS/storage policies cho toàn inventory; giữ exact GPS/private data tách public projection | Positive runtime path qua; anon/auth direct access đúng policy |
| D136-T04 | Forward/rollback drill trên clone; chống loss, lock dài, orphan; validate indexes/transaction/outbox | Snapshot/count/schema/grants sau restore khớp; có lock/time budget và abort |
| D136-T05 | Chạy DB integration thật và direct role probes; Redis key namespace/TTL/read-write grants theo deployment | Không dùng service-role bypass để ký RLS PASS; đọc lại effective grants |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D136-V01 | Direct anon/A/B SQL/API/Storage access | Cùng row/object với từng role; allow/deny đúng; privileged control riêng, không thay mọi role bằng admin |
| D136-V02 | Runtime/worker DDL/admin/RPC abuse | Runtime không grant/DDL/traverse schema cấm; worker chỉ làm job được cấp; normal transaction vẫn qua |
| D136-V03 | Migration forward/rollback và RLS fail mode | Readback schema/grants/count; controlled policy omission bị test phát hiện; không mất exact-location privacy |
| D136-V04 | Persistence/transaction/outbox/TTL thật | PostgreSQL constraints/race/retry đúng; rejected write không event; Redis expiration/restart không revive key không hợp lệ |

**Output riêng:** live-vs-source policy diff, migration/rollback pack, effective-role proof, four-suite DB integration logs.  
**PASS:** 100% applicable grants/RLS/storage controls có direct-role proof, no privilege bypass; migration reversible theo contract và no data loss.  
**Rollback/stop:** không tự chạy cloud-proof/bootstrap script trên URL chưa xác nhận; snapshot exact target trước migration. Drift bất ngờ hoặc lock/time cap hết thì dừng và rollback có readback.

### Day 137 — TEST: Cross-role API và persistence toàn chức năng

**Trạng thái hiện hành R34:** PASS —12/10/2026;325canonical/59state đã nghiệm thu; early-security signoff, exact-owned cleanup và checklist deltaD113–126 có bằng chứng. [Gate R34](<D:/My Playground/PawMate/docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json>). Trạng thái R24 ngay dưới là lịch sử được giữ nguyên, không phải current gate; task/entry/test/rollback contract không đổi. Chưa mởD113/138.
**Trạng thái:** IN_PROGRESS — BLOCKED (2026-10-06 R24); 305/325 explicit canonical bindings, còn20 chưa promote. R24 offline preparation:15case contract,38tests PASS, native-contract RED/GREEN, scoped independent findings resolved; cloud/API0, Auth authority pending, không cộng denominator. R22 có9native state journeys; R23photo5 giữ PARTIAL/staged vì closure muộn. Full59state/field/effect/privacy/sign-off và quality chưa hoàn tất. Lịch sử failures/gates giữ nguyên; không mở Day113/138. Xem report/gate R24 preparation và R23 runtime disposition.  
**Entry:** D136 PASS; baseline D130–136 thống nhất; DB/Redis/Storage thật cho fixture.  
**Owner:** QA; Backend/DB hỗ trợ điều tra, không sửa production mặc định.  
**Phạm vi/source:** toàn route/role matrix, four existing conditional DB suites, Adoption/Chat/Preferences persistence contracts và security tests mới.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D137-T01 | Reconcile routes/roles/flags với code cuối; bind từng case vào fingerprint/fixture, không dùng counts D112 làm denominator | Coverage matrix khóa trước acceptance |
| D137-T02 | Chạy owner/outsider/anon/hai shelter qua Pet/Health/Vet/Rescue/Adoption/Chat/Prefs | API + DB/outbox/object readback kiểm tra positive và rejected writes |
| D137-T03 | Chạy bốn suite DB integration không skip; mở cases concurrent/idempotency/state/rollback | Counts raw, environment engine/extensions và independent SQL oracle |
| D137-T04 | Regression private media/token/quota trên build tích hợp; kiểm tra flag-off direct API | Không hồi quy D131–134 khi sửa authorization/RLS |
| D137-T05 | Close defects bằng deviation nếu cần, cleanup và ký gate early security; tạo delta checklist cho D113–126 | Không triển khai UI Day113 trong Day này; bàn giao điều kiện revalidation |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D137-V01 | Toàn endpoint × role × resource state | Expected fields/status đúng; deny không data/side effect; no unreviewed route |
| D137-V02 | Conditional DB execution và race/idempotency | Không skip; DB commit/rollback và effect count chứng minh kết quả atomic |
| D137-V03 | Cross-feature media/privacy/quota/flag isolation | Không đọc private media bằng đường public, không exact GPS leak, không bypass server-disabled feature |
| D137-V04 | Manifest/cleanup + stale proof guard | Hash khác source, case thiếu SQL oracle, skip hoặc stale fixture đều bị từ chối; valid pack qua |

**Output riêng:** early-security sign-off, route/role coverage final, live DB proof, security delta checklist D113–126.  
**PASS:** full applicable matrix đạt, all mandatory DB cases executed, no P0/P1/Critical/High, cleanup/readback đạt. Khi user yêu cầu tiếp execution, D113 mới có entry D112+D137 hợp lệ.  
**Rollback/stop:** không mở D113 để né failure; fixture cleanup chỉ theo run IDs. Nếu D113–126 thay security controls, đánh dấu proof invalidated và bắt buộc rerun tại D138/147.

### Day 138 — Media pipeline an toàn dùng chung

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D137 PASS và D126 PASS; source delta D113–126 được reconcile trước sửa.  
**Owner:** Backend + Flutter media; QA duy trì corpus ảnh/video an toàn.  
**Phạm vi/source:** `review-photo-storage.ts`, `rescue-media-sanitizer.ts`, upload/complete services và consumer Pet/Rescue/Adoption/Chat/Vet; SEC-02. Không tự viết parser/codec thay thư viện chuẩn.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D138-T01 | Reconcile delta bảo mật từ D137; inventory mọi upload/read path và format; RED Vet review photo thiếu sanitizer chung | Chính sách format/bytes/pixel/duration/concurrency theo từng purpose, có request body cap trước decode |
| D138-T02 | Dùng chung byte-signature/decode validation, dimension/pixel limits, metadata policy và processing timeout | Declared MIME/base64 hợp lệ chưa đủ; memory/CPU được bound trước xử lý tốn kém |
| D138-T03 | Strip EXIF/GPS và metadata nhạy cảm; normalize safe filename/object key/content headers; cache theo public/private | Output bytes được kiểm tra lại; không chỉ trả metadataRemoved=true |
| D138-T04 | Upload ticket TTL/owner/purpose, duplicate complete, failed upload cleanup, media URL trust theo producer | Không hoàn tất ticket user khác; không orphan vô hạn hoặc public cache private object |
| D138-T05 | GREEN corpus trên mọi feature; safe rollout valid imagery/video, thumbnail/crop/accessibility regression | Ảnh hợp lệ đúng tỷ lệ/chất lượng, asset anchor/nav không thay; no upload regression |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D138-V01 | MIME mismatch, truncated/malformed, huge dimensions, nested/oversized payload | Reject trước lưu public/parse quá budget; hợp lệ sát biên vẫn nhận; không dùng malware thật |
| D138-V02 | JPEG/PNG/WebP/video nếu supported có metadata fixture | Download output rồi kiểm tra GPS/EXIF/format/dimensions; unsupported format bị deny rõ |
| D138-V03 | Ticket replay/owner swap/expiry/cancel/timeout | Object/reference/effect count đúng; cleanup orphan đúng namespace; failed complete không public hóa |
| D138-V04 | Cross-feature positive regression và delta D113–126 | Pet/Vet/Rescue/Adoption/Chat hiển thị đúng; control D137 bị delta tác động được rerun |

**Output riêng:** upload-path/policy matrix, sanitized corpus report, processing resource bounds, delta revalidation register.  
**PASS:** mọi upload path dùng policy phù hợp, output bytes sạch metadata cấm và resource use trong cap; không lộ private qua cache/URL.  
**Rollback/stop:** giữ object gốc fixture riêng; rollback không trả unsafe path phục vụ user. Codec/dependency upgrade cần compatibility và audit riêng trong allowlist, không nâng toàn toolchain.

### Day 139 — Dữ liệu trên thiết bị, draft và backup

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D138 PASS; data classification/retention draft và account-switch policy đã duyệt.  
**Owner:** Flutter/platform.  
**Phạm vi/source:** `adoption_request_chat_draft_store.dart`, auth session coordinator/store, SharedPreferences/temp media/cache, Android manifest/backup và iOS protection. Reuse secure auth storage, không coi base64 owner key là encryption.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D139-T01 | Inventory dữ liệu disk/temp/log/clipboard/backup theo owner/sensitivity/TTL; RED plaintext private draft hoặc missing purge có thực | Data map có save/read/delete/restore path và retention reason |
| D139-T02 | Minimize persisted payload; đưa secret/private draft vào storage phù hợp, encrypt bằng thư viện chuẩn khi cần | Key ở Keystore/Keychain; migration từ legacy JSON có recovery, không hard-code key |
| D139-T03 | Owner-scoped purge/logout/account switch, TTL, late-save guard, temp media deletion theo policy | A→logout→B không thấy A; pending async write không hồi sinh draft/phiên |
| D139-T04 | Backup/data extraction Android, iOS file protection/backup exclusions, failure modes keystore locked/restored | Merged artifact config và storage behavior thực tế, không chỉ source XML |
| D139-T05 | GREEN device tests offline/restart/process death/storage error; UX error/recovery và golden smoke | Giữ draft hợp lệ khi policy cho phép; không phá user flow bằng silent data loss |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D139-V01 | A save/logout/B login, race save/logout và TTL | Files/key namespace/cache không còn private A ngoài policy; B UI/API không nhận stale A |
| D139-V02 | Legacy draft migration/corruption/process death | Atomic migration hoặc recovery đúng; không crash, không plaintext fallback khi secure storage fail |
| D139-V03 | Backup/restore và device lock theo từng platform | Token/private data không ở backup cấm; restore không tạo session hợp lệ cũ; đọc disk/backup fixture làm oracle |
| D139-V04 | Offline/restart + safe local UX | Valid draft còn đúng policy, failure có recovery và button reachable; no secret/token trong log/clipboard |

**Output riêng:** mobile data/retention map, migration/purge tests, merged backup configuration và device filesystem evidence.  
**PASS:** sensitive payload được bảo vệ theo classification, purge/TTL/restore có proof; không phá session/offline UX. Android và iOS requirements được triển khai, fresh cross-platform acceptance chốt ở D141.  
**Rollback/stop:** không xóa dữ liệu thật để test; backup fixture có owner rõ. Không rollback mã hóa thành plaintext không kiểm soát; missing iOS proof không được ghi như đã test.

### Day 140 — Privacy lifecycle, consent và retention

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D139 PASS; DEC-04 có quyết định PO/privacy owner và scope implementation rõ.  
**Owner:** PO chốt policy, Backend/Flutter triển khai, operator xử lý retention vận hành.  
**Phạm vi/source:** exact GPS/private projections, chat/request/media, preference/consent, logs/temp/backup policy; SEC-09. Account deletion/export mới không tự động nằm trong scope v1 đã chốt.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D140-T01 | Chốt bảng data×purpose×visibility×retention×deletion trigger×owner, shared-resource và backup expiry | Không dùng “xóa tất cả ngay” khi backup/provider chưa bảo đảm; copy khớp behavior |
| D140-T02 | Enforce minimization/redaction exact GPS/contact/PII qua DTO/events/push/search/export hiện có | Server quyết định disclosure theo role/privacy state, không dựa chỉ preference UI |
| D140-T03 | Retention jobs cho expired drafts/tickets/private GPS/log/media theo policy; retry/idempotency, dry run rồi fixture execution | Có deletion ledger/count/recovery; không xóa reference đang dùng hoặc shared data trái policy |
| D140-T04 | Account lifecycle/report abuse: ghi quyết định supported/not-in-v1; nếu thêm deletion/export thì duyệt deviation/API/SRS trước code | Nếu không thêm, document hỗ trợ/xử lý quyền dữ liệu và release implications; không giả có nút/chức năng |
| D140-T05 | Test consent version/change/revoke và retention; privacy owner review wording/limitations | Evidence technical, không tuyên bố đáp ứng toàn bộ luật từ test kỹ thuật |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D140-V01 | Public/private GPS/contact tại mọi output channel | So field bytes/coordinates theo role; exact fixture không xuất hiện public/log/push ngoài contract |
| D140-V02 | Retention trước/đúng/sau deadline, worker retry/failure | DB/storage/cache/outbox readback đúng; job hai lần không double-effect; failure recoverable |
| D140-V03 | Consent/revoke/account lifecycle trong scope duyệt | New actions dùng consent hiện hành; session/data treatment theo policy; feature N/A có rationale và release decision |
| D140-V04 | Backup/shared data và report/abuse owner | Deleted fixture không hồi sinh trái policy sau restore; shared record giữ đúng; report không spam/vượt quyền |

**Output riêng:** privacy lifecycle contract, consent/copy alignment, retention dry-run/execution, account lifecycle decision hoặc deviation rõ.  
**PASS:** policy được duyệt và enforced ở mọi applicable path; no unexplained retention/visibility gap. N/A không được che requirement bắt buộc trước release; chức năng mới ngoài scope phải được estimate/gate riêng.  
**Rollback/stop:** không chạy irreversible purge trên user data; dry-run/readback/snapshot trước job. Thiếu quyết định privacy thì BLOCKED ở D140, không tự chọn policy pháp lý.

### Day 141 — TEST: Mobile storage, upload và privacy hai nền tảng

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D140 PASS; Android và iOS test target/fixtures cùng source sẵn, DEC-05 hoàn tất.  
**Owner:** QA mobile/security; platform owner hỗ trợ filesystem/backup proof.  
**Phạm vi/source:** D138–140 và control liên quan D132; production-mode/testable platform artifacts, không dùng Android để suy ra iOS.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D141-T01 | Freeze artifact/platform/config; map data paths và media features vào từng Android/iOS case | Device/OS/build identity rõ; N/A theo platform capability có rationale |
| D141-T02 | A→logout→B, late response/save, offline/restart/death, secure storage lỗi, backup/restore | UI + filesystem/key/backup oracle cho private data/session, không chỉ screenshot |
| D141-T03 | Chạy corpus qua mọi uploader, download/sanitize/private link/cache/revoke | Byte inspection/Storage permissions độc lập với UI success |
| D141-T04 | Retention/consent/GPS/channel leak/partial deletion recovery và valid UX | Negative privacy + positive business flow, text scale/error recovery không regress |
| D141-T05 | Review video/file/network artifacts, scan PII; cleanup và defect deviation nếu cần | Hai platform coverage đầy đủ hoặc gate chưa PASS, không lấp bằng mock |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D141-V01 | Owner switch/purge/TTL/migration trên Android+iOS | Không private A visible cho B trên disk/backup/UI; valid owner data còn đúng policy |
| D141-V02 | Secure storage fail/restore/restart | No plaintext fallback/revived session; lỗi có recovery, private notifications/preview theo risk contract |
| D141-V03 | All-feature upload/download/revocation | Corpus malformed reject, valid image render; metadata/cache/participant boundaries đúng |
| D141-V04 | Privacy/retention/consent end-to-end | DB/storage/outbox/push/log proof đồng nhất; job failure retry an toàn, no stale scope disclosure |

**Output riêng:** cross-platform security matrix, filesystem/backup/media byte proofs, privacy acceptance and defect report.  
**PASS:** mọi applicable D138–140 case đạt cả nền tảng cần thiết, no skip thay proof; P0/P1/Critical/High=0, cleanup đọc lại đúng.  
**Rollback/stop:** giữ first failure, không thay simulator proof bằng lời khẳng định physical device. Missing Mac/signing/device làm blocked lane tương ứng, không chạy lại Android để tăng số PASS.

### Day 142 — Security CI, dependency và supply-chain

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D141 PASS; repo/workflow owner và quyền thay required checks được xác nhận riêng nếu ngoài local.  
**Owner:** DevOps; Backend/Flutter review tool applicability.  
**Phạm vi/source:** `.github/workflows/ci.yml`, package/pubspec locks, dependency policy, build/signing pipeline, artifact provenance. Không sửa org/repo protection hoặc cloud secrets chỉ vì có quyền đọc local file.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D142-T01 | Inventory actual CI branches/jobs/secrets/signing/runner; phân loại SAST coverage TS/Dart/native và blind spots | Dùng công cụ hỗ trợ stack thực tế; không áp recipe Express cho Fastify hoặc claim Dart scan từ JS-only tool |
| D142-T02 | Add required lint/tests/SAST/secret/dependency checks fail-closed; policy severity/expiry/N/A | Không cho omitted job/scaffold if-present báo xanh; log redaction, allowlist hẹp có owner |
| D142-T03 | Least-privilege workflow token, pinned actions/tool versions, untrusted PR isolation, protected signing context | PR không đọc secrets hoặc ghi artifact release; config proof tách deployed branch-protection proof |
| D142-T04 | SBOM theo backend/mobile/native/container artifact; supply-chain provenance, signing key handling và update SLA | Artifact hash → lock/input/runner/SBOM; không chứa credential hoặc QA launcher |
| D142-T05 | Positive clean fixture + safe negative secret/vulnerable-policy/omitted-job fixtures; verify CI run/rollback | Required jobs thực sự chạy, không chỉ YAML lint; local proof không giả live CI proof |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D142-V01 | Secret/SAST/dependency gate | Harmless sentinel/controlled vulnerable fixture bị fail đúng rule; clean fixture qua; không commit secret thật |
| D142-V02 | Omitted/skipped job và exception hết hạn | Gate fail nếu job chưa chạy hoặc exception stale; cannot approve artifact từ skip |
| D142-V03 | PR permissions và signing separation | Effective CI permissions đúng, untrusted code không thấy secret; release job chỉ chạy allowed context |
| D142-V04 | SBOM/provenance/build binding | Tampered hash/lock/dependency inventory bị reject; artifact hợp lệ khớp source/inputs/SBOM |

**Output riêng:** security CI checks, rule/tool applicability inventory, SBOM/provenance template + real run, advisory risk/expiry register.  
**PASS:** required checks chạy thật ở target được duyệt, negative fixtures fail đúng, source/artifact scans đạt policy; low dev advisory cũ có xử lý hoặc exception còn hạn, không bị quên.  
**Rollback/stop:** backup workflow/config trước thay đổi; không tắt required checks để lấy xanh. Nếu thiếu quyền protection/runner/secret, giữ trạng thái configured-only và BLOCKED cho proof cần live.

### Day 143 — Runtime, TLS, logs và kiểm soát vận hành

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D142 PASS; DEC-06 staging scope/operator/quota được duyệt.  
**Owner:** DevOps/operator; Backend cho logging/worker behavior.  
**Phạm vi/source:** `backend/Dockerfile`, entrypoint/logger, deployment/reverse proxy/DB/Redis/Storage settings, worker; SEC-08. Phải phân biệt repo-config với config đang chạy.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D143-T01 | Snapshot actual staging image/user/network/TLS/proxy/IAM/readiness/log retention và rollback | Exact target/image/PID/deploy revision; secret-safe effective config |
| D143-T02 | Non-root, minimal production dependencies, filesystem writable allowlist, bounded resources, DB/Redis least privilege/TLS | Runtime chạy với quyền cần thiết, temp/media processing vẫn hoạt động |
| D143-T03 | HTTPS/proxy/trusted headers/timeouts/edge+API quotas; CORS/CSRF chỉ theo client auth model thực | Không coi CORS là authorization; không mở permissive origin để sửa mobile lỗi |
| D143-T04 | Structured audit events/redaction; alert và worker controls có actor/resource/result/correlation, không raw chat/token/exact GPS | Canary secret/PII không hiện trong log; health endpoints không lộ config/stack |
| D143-T05 | Staging outage/recovery, safe quota test, log access/retention, deploy rollback readback | Request + config + metrics chứng minh effective controls, no orphan process/fixture |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D143-V01 | Container/runtime least privilege | Non-root thực, write ngoài allowed path/admin DB action bị chặn; normal API/worker chạy |
| D143-V02 | TLS/proxy/quota/network exposure | Insecure endpoint/forged header không bypass; allowed request đúng; DB/Redis không public ngoài policy |
| D143-V03 | Logging/redaction/access/alert | Sentinel ở input/header/error không leak; security event tới test sink đúng correlation; unauthorized log access reject |
| D143-V04 | Provider/DB/Redis outage và rollback | Readiness fail đúng, bounded retry, recovered dịch vụ; state/effects đúng, rollback image/config kiểm chứng |

**Output riêng:** effective-runtime hardening report, deployment diff/rollback, redaction/audit evidence, alert ownership/runbook.  
**PASS:** actual staging config/traffic proof đạt controls, no sensitive logging hoặc unlimited retry; cleanup/rollback readback thành công.  
**Rollback/stop:** chỉ target được cấp quyền; không đổi host firewall/proxy hoặc production services. Vượt cost/time cap hay cleanup không bảo đảm thì dừng, giữ evidence.

### Day 144 — Signed Android/iOS release hardening

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D143 PASS; signed Android/iOS build lane và device readiness hợp lệ.  
**Owner:** Flutter/platform; operator giữ signing credentials.  
**Phạm vi/source:** `app_dio.dart`, `system_proxy_override_io.dart`, Android/iOS release configuration/intents/links, existing Day78 signing/HTTPS guards; SEC-06. Có proxy override không tự đồng nghĩa TLS bypass.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D144-T01 | RED invalid release endpoint/diagnostic setting nếu hiện chưa chặn; inventory merged manifests/entitlements | Build input và artifact proof, không chỉ static source scan |
| D144-T02 | Release reject localhost/HTTP/test API, diagnostic proxy/test launcher; strict TLS trust bằng platform policy | Debug QA vẫn có scope rõ, không bundle test-only entrypoint/data/secret vào production |
| D144-T03 | Android exported components/permissions/backup, iOS ATS/keychain/protection/entitlements; WebView nếu tồn tại | Least privilege compatible với actual features; no arbitrary insecure exception |
| D144-T04 | Validate deep link/auth-return path, tel/map/share/untrusted URI; pinning/attestation chỉ nếu threat model chọn | Không tự thêm pinning phá rotation/TalkBack; links không bỏ qua backend authorization |
| D144-T05 | Build/sign exact APK/AAB/IPA, verify embedded config/certificates, device install/network/intent/backup smoke | Artifact hash và source binding, actual release behavior trên đúng platform |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D144-V01 | Release HTTP/localhost/proxy/test-entrypoint fixture | Build/runtime fail-closed theo contract; valid HTTPS build hoạt động; no QA launcher/fixture data trong artifact |
| D144-V02 | Invalid/expired/hostname-mismatch TLS và valid endpoint | Invalid trust không connect, valid server qua; không claim chống mọi MITM nếu không pinning |
| D144-V03 | Exported components/deep link/URI và auth return | Untrusted input không mở private screen/action trái quyền; allowed tel/map/share đúng intent |
| D144-V04 | Signed artifact backup/permissions/platform smoke | Merged config/hash/signing đúng; actual app chạy, no crash/secret leakage; iOS có artifact/device riêng |

**Output riêng:** signed release security checklist/artifact hashes, platform dynamic tests, endpoint/intents regression.  
**PASS:** signed artifact final đạt relevant platform/network controls, không debug/localhost/fake mode; no platform proof được thay bằng source config.  
**Rollback/stop:** không lộ signing key; không cài vào user device không thuộc scope. Missing iOS signing/device hoặc product behavior mới cần deviation thì BLOCKED đúng lane.

### Day 145 — TEST: Integrated security và pentest staging

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D144 PASS; final target/roles/scanner version/request-cost envelope/cleanup được khóa.  
**Owner:** QA/security reviewer; ưu tiên người khác implement, nếu cùng người phải disclosure và PO review.  
**Phạm vi/source:** App/API/Storage/DB/worker và signed mobile artifact hiện có; chỉ target staging được cấp quyền, không public target ngoài scope.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D145-T01 | Reconcile D130 matrix với artifact/deployment cuối, threat paths và role setup; lock rate/bytes/time cap | Không scanner mù vào endpoint login-only rồi claim toàn API |
| D145-T02 | Black/gray-box account takeover/replay/BOLA/function privilege/mass assignment/flag bypass | Allowed và denied path qua direct API không phụ thuộc UI ẩn button |
| D145-T03 | Private media/upload/input/resource abuse và provider cap; server fetch/browser/realtime chỉ khi applicable | Chứng minh bytes/DB/log effects, không malware thật hoặc unbounded load |
| D145-T04 | Triangulate UI/network/DB/Storage/audit; validate false positives thủ công; retain first failure | Finding severity từ impact thật, không hạ severity chỉ để PASS |
| D145-T05 | Sửa theo deviation nếu được duyệt, targeted + cross-impact retest trên build cuối; cleanup/sign-off | No unresolved required failure; source/artifact mới invalidates evidence liên quan |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D145-V01 | Auth/session/role takeover chains | Invalid actor không nhận quyền/token/data; valid actor còn làm đúng chức năng, session oracle độc lập |
| D145-V02 | API/resource/media cross-account và flags | BOLA/IDOR/replay/private object paths không leak/write; flag-off chặn backend, no hidden side effect |
| D145-V03 | Upload/input/abuse/resource/external fetch | Bounded request cap và parser response đúng, no provider cost vượt cap; actual SSRF/XSS/CSRF only if applicable |
| D145-V04 | Findings revalidation/evidence integrity | Reproduce finding/patch red-green; scanner zero issue không đủ; mọi matrix row có expected/actual/owner/build |

**Output riêng:** staging pentest/abuse report, reproducible findings, residual risk decisions có expiry, final-build retest index.  
**PASS:** all applicable controls có proof, no P0/P1/Critical/High; Medium/Low theo policy đã duyệt, cleanup đạt; missing tests không đổi thành accepted risk.  
**Rollback/stop:** một correction cho harness class; target/budget drift thì dừng. Product defect ngoài scope phải deviation, không mở D146 khi D145 chưa PASS.

### Day 146 — TEST: Rotation, restore và incident drill

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D145 PASS; DEC-06 RTO/RPO/alert/target/rollback được duyệt, có backup fixture và credential test.  
**Owner:** DevOps/operator chủ trì, QA đo độc lập, PO xác nhận incident communication.  
**Phạm vi/source:** staging JWT/provider/worker secret versions, DB/private storage backups, key dependencies, incident runbook. Không rotate production credentials.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D146-T01 | Khóa drill timeline, test keys, backup version, isolated restore target và expected counts/data-grants | Không dùng backup chưa xác minh nguồn hoặc chứa user data chưa được phép |
| D146-T02 | Simulate compromised test key; rotate/revoke với overlap theo policy, verify multi-instance sessions/worker | Old token/key reject đúng window, valid new session/provider call hoạt động |
| D146-T03 | Restore DB + private Storage + encryption dependencies vào isolated target; replay migrations/retention tombstones | Không chỉ backup job success: đọc dữ liệu, grants, object bytes, deleted-record policy sau restore |
| D146-T04 | Drill private URL leak/upload spam/provider outage; alert/test channel, containment/owner escalation | Đồng hồ phát hiện/response/recovery thực; không gửi incident giả vào channel production |
| D146-T05 | Verify recovery/rollback, revoke/delete test credentials, restore environment rồi cleanup/readback | Runbook cập nhật từ actual, còn failure thì giữ Day chưa PASS |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D146-V01 | Key rotation/revoke/cached token hai instance | Old credential không dùng được sau window; new credential hoạt động, no downtime ngoài SLO |
| D146-V02 | Backup restore data+grants+keys+private objects | Hash/count/query/participant permission đúng; deleted fixture không hồi sinh trái policy |
| D146-V03 | Detection/containment/recovery drill | Alert có timestamp/recipient/correlation; RTO/RPO và response objectives đo được, không chỉnh ngưỡng sau actual |
| D146-V04 | Cleanup/rollback and secret residue | Test key revoked, isolated target/fixture/process cleanup đúng, config readback khớp snapshot và log sạch |

**Output riêng:** rotation/restore/incident proof packs, measured RTO/RPO, runbook có owner và escalation checklist.  
**PASS:** cả rotation, actual restore và incident drill đạt mục tiêu D130/DEC-06, no privacy/grant regression; cleanup/provenance đúng.  
**Rollback/stop:** không phục hồi compromised secret trở lại active; dùng version an toàn. Chạm production/user backup hoặc không bảo đảm cleanup thì dừng xin scope riêng.

### Day 147 — Full security regression và sign-off trước release

**Trạng thái:** PLANNED_NOT_STARTED.  
**Entry:** D146 PASS; risk/decision register cập nhật, final source/build/deployment được freeze.  
**Owner:** Tech lead + QA + PO; operator/platform ký phần trách nhiệm thực tế.  
**Phạm vi/source:** toàn applicable security controls, integrated 32 canonical/detail/state flows, five-anchor navigation và relevant accessibility; không thay D127 performance/data-integrity hoặc D129 joint release.

**Tasks theo thứ tự:**

| ID | Việc cụ thể | Kết quả kiểm tra được |
|---|---|---|
| D147-T01 | Freeze final inputs/artifacts/deployment/config policies; reconcile every control→case→platform→evidence | Không lấy green khác SHA hoặc khác environment thay final-build acceptance |
| D147-T02 | Chạy mandatory mobile/backend lint/tests/build/coverage/contracts/DB integrations, security CI/dependency/secret scans | Counts thật, fresh conditional execution; không skip case required |
| D147-T03 | Final risk-based security journeys và impacted functional/UI/accessibility regression; revalidate post-fix deltas | Reuse stable historical evidence chỉ có hash+impact rationale và gate cho phép; no broad Day103 harness restart |
| D147-T04 | Review findings/residual policy, manifest/cleanup validators, independent reviewer/signatures | No Critical/High/P0/P1, no missing proof, exceptions có owner/expiry và không trái release requirements |
| D147-T05 | Đóng security gate/ledger/checkpoint; tạo change-impact checklist D127–129 và incident handoff | Day127 đủ entry mới nhưng không tự release; bất kỳ source/security delta sau đây kích hoạt revalidation |

**Test và oracle:**

| ID | Kiểm chứng | Oracle / negative control |
|---|---|---|
| D147-V01 | Full regression + all applicable security cases | Actual counts/exit/logs/build hash, no required skip; functional flows vẫn đúng dữ liệu/quyền |
| D147-V02 | Media/privacy/session/authorization on final artifacts | Direct API/object/DB/device oracles khớp matrix; không chỉ test UI screenshots |
| D147-V03 | Acceptance validator fail-closed | Missing case/platform/video khi bắt buộc, stale source, wrong hash, collector/scanner failure, unapproved risk đều reject; valid pack qua |
| D147-V04 | Release freshness/cleanup/sign-off | Source+config/artifact signed đúng, cleanup readback, chữ ký thật; post-D147 delta không được giữ green cũ vô điều kiện |

**Output riêng:** final security acceptance report/gate, signed manifests/SBOM references, release security delta checklist và owner handoff.  
**PASS:** full applicable security matrix và cả acceptance/cleanup validators PASS trên source/artifact cuối; no unresolved blocking finding, all required approvers ký; D127 chỉ mở khi entry D126+D147 hợp lệ.  
**Rollback/stop:** không chỉnh gate D112/D103 hoặc đổi feature flags để tạo kết quả. D127/D128 có security-impacting change thì security gate trở thành cần revalidation trước D129; không gọi đó là “đã PASS rồi nên bỏ qua”.

## 4. Coverage theo chức năng và finding

| Surface / requirement | Implement | Proof độc lập / final | Điểm không được bỏ sót |
|---|---|---|---|
| Auth/register/verify/refresh/logout/OAuth enabled | D131/D133 | D134/D145/D146/D147 | Token/session revocation, provider outage, distributed limits; giữ production auto-verify guard đã có |
| Home/Pet/Profile/Health/Reminder/Notification | D135/D139/D140 | D137/D141/D147 | Owner-only data, worker side effect, push/private fields, local purge |
| Vet/map/review/photo/helpful/report | D133/D135/D138 | D137/D141/D145 | Review sanitizer chung, safe provider/spend, report abuse, server validation |
| Rescue/location/draft/publish/comments/status | D135/D136/D138/D140 | D137/D141/D145 | Exact GPS vs public projection, owner/mass assignment, feature flag server-side |
| Adoption/filter/request/My Requests/shelter decision | D133/D135/D139 | D137/D141/D145 | Cross-shelter access, closed/deleted state, duplicate requests, sensitive draft |
| Chat/message/read/media/participants | D132/D133/D135/D139 | D134/D137/D141/D145 | Public object URL bypass, participant revocation, read state, private cache |
| DB/RLS/Redis/Storage/worker | D131/D136/D143 | D137/D145/D146 | Runtime-vs-admin grants, direct role proof, transaction/outbox and restore |
| Mobile endpoints/keys/backup/intents | D139/D144 | D141/D145/D147 | Artifact không debug, safe external URI, Android/iOS proof riêng |
| CI/signing/SBOM/logs/ops | D142/D143 | D145/D146/D147 | Required check thật, secrets không lọt artifact, restore không chỉ backup-success |

| Finding seed | Day xử lý chính | Gate đóng tối thiểu |
|---|---|---|
| SEC-01 public chat media | D132 | D134 + final revalidation |
| SEC-02 review-photo validation | D138 | D141 |
| SEC-03 production fail-open config | D131 | D134 |
| SEC-04 distributed quota/abuse gap | D133 | D134/D145 |
| SEC-05 private draft/storage lifecycle | D139 | D141 |
| SEC-06 release/networking platform gaps | D144 | D145/D147 |
| SEC-07 RLS/authorization proof gap | D135/D136 | D137 |
| SEC-08 CI/runtime/operations gaps | D142/D143 | D145/D146 |
| SEC-09 privacy lifecycle/policy gaps | D140 | D141/D146 + PO decision |

## 5. Test runner và chứng cứ thực thi

Các command dưới đây đã đối chiếu runner/path hiện có; chỉ là kế hoạch, **chưa chạy trong lượt viết roadmap**. Khi execution bắt đầu phải đọc lại CLI/toolchain live. Backend dùng **Jest**, không dùng Vitest command suy đoán. Mọi suite mới dưới đây là phần sẽ bổ sung ở Day tương ứng, không coi file chưa tồn tại là artifact.

| Layer | Working directory | Command/điều kiện | Oracle bắt buộc |
|---|---|---|---|
| Backend static/regression | `backend` | `npm run lint`; `npm test`; `npm run build`; `npm run test:coverage` | Raw stdout/stderr + exit/count/coverage; không coi coverage là proof security |
| Backend auth focused | `backend` | `npm test -- --runTestsByPath tests/auth.service.test.ts tests/auth.routes.test.ts tests/supabase-auth-gateway.test.ts tests/oauth-verifier.test.ts` | Cases/token/session assertions thực; source hash đúng |
| Backend media focused | `backend` | `npm test -- --runTestsByPath tests/rescue.media.storage.test.ts tests/rescue.media.service.test.ts tests/rescue-media-sanitizer.test.ts` + security tests mới | Bytes/permission/output behavior, không mock-only acceptance |
| Database | `backend` | Bốn suite: `rescue.persistence.integration.test.ts`, `rescue.read.persistence.integration.test.ts`, `rescue.day36.persistence.integration.test.ts`, `day70.prisma-transaction.integration.test.ts` | Set explicit disposable test URL, enable đúng opt-in, no skip; SQL role/side-effect readback |
| Schema/contracts | `backend` | `npm run prisma:validate`; `npm run contract:day59`; generate chỉ khi build inputs yêu cầu | Exit + contract/schema proof; không tự bootstrap cloud |
| Flutter static/regression | `mobile` | `flutter analyze`; `flutter test`; `flutter test --coverage` | Counts/skip identity/coverage/source fingerprint |
| Auth live-backend | `mobile` | `flutter test test/features/auth/auth_logout_api_integration_test.dart --dart-define=RUN_LOCAL_AUTH_INTEGRATION=true --dart-define=PAWMATE_AUTH_INTEGRATION_BASE_URL=http://127.0.0.1:3000` | Backend local đúng artifact và seeded test account; actual logout/revoke, không chạy vào production |
| Device | `mobile` | `flutter test integration_test/<journey>.dart -d <owned-device-id>` với journey hiện hữu hoặc test mới đã tạo | Device/OS/build, UI+network+filesystem oracle phù hợp; schema/semantics không thay behavior |
| Dependencies | `backend`, `mobile`, CI | `npm audit --json`, `flutter pub outdated --json` để inventory + scanner advisories đã chọn hỗ trợ Dart/native/container | `outdated` không phải vulnerability scanner; version/CVE reachability và severity policy |
| Release | `mobile`, macOS lane | Approved existing signing/build scripts, exact APK/AAB/IPA; D144 khóa command/config | Signed artifact hash, embedded settings, actual install/launch/TLS/intents/backup proof |

DB opt-ins đã có: `PAWMATE_RESCUE_DB_INTEGRATION=1` và `PAWMATE_DAY70_DB_INTEGRATION=1`; phải cấp rõ `PAWMATE_RESCUE_TEST_DATABASE_URL` / `PAWMATE_DAY70_TEST_DATABASE_URL` trỏ disposable target, không để fallback sang `DATABASE_URL` thật. Không đặt `PAWMATE_ALLOW_REMOTE_*` để vượt guard nếu chưa có target/quyền riêng. Four-suite command dùng Jest `--runTestsByPath` với đúng bốn tên trên. Các script `db:*:cloud-proof`/`supabase:bootstrap` có khả năng ghi bên ngoài, không chạy như một lệnh lint.

Có thể dùng HTTP/SQL/storage/filesystem oracle đơn giản để giảm thời gian harness. Chỉ thu video/focus khi control thật sự cần proof UI/accessibility; không ép mọi API testcase thành một journey emulator.

## 6. Điều kiện cập nhật roadmap và release

1. Đây là **planning addendum**, thay thứ tự entry tương lai chứ không thay scope Day cũ. Main roadmap giữ nguyên toàn bộ body Day79–129 và lịch sử ledger.
2. D113 kế thừa D112 và thêm D137; D138 phụ thuộc D126+D137; D127 kế thừa D126 và thêm D147. Không có vòng dependency.
3. Các TEST/FIX pair cũ giữ scope, nhưng không được dùng wording chuyển FIX để bỏ qua một blocking gate. Nếu cần sửa khi TEST chưa PASS, ghi deviation/contingency trong cùng Day trước, không mở Day mới tùy tiện.
4. D127 vẫn kiểm thử performance/data-integrity/privacy; D128 fix/RC; D129 joint release. Security addendum không thay bằng chứng iOS/VoiceOver/GPS phần cứng hoặc quyền rollout production.
5. Sau D147, mọi source/dependency/build flag/storage policy/deployment/secret-version delta phải được map vào controls bị ảnh hưởng. Rerun focused + cross-impact và full gates phù hợp trên artifact mới; append revalidation, không sửa evidence lịch sử.
6. Day130 chỉ bắt đầu khi user yêu cầu execution và entry readiness đạt. Yêu cầu “lưu vào roadmap” không được chuyển thành production implementation.

## 7. Tài liệu chuẩn và giới hạn áp dụng

- Pin [OWASP ASVS stable 5.0.0](https://github.com/OWASP/ASVS) cho web/API controls và versioned requirement IDs tại D130; không dùng master tự thay denominator.
- [OWASP MASVS](https://mas.owasp.org/MASVS/) định hướng mobile controls; khóa phiên bản/commit và applicability ở D130, không tự tuyên bố chứng nhận.
- [OWASP API4:2023 — resource consumption](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/) làm cơ sở quota/bytes/concurrency/provider spend, không chỉ rate per IP.
- [Supabase bucket fundamentals](https://supabase.com/docs/guides/storage/buckets/fundamentals) và [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) cho public/private boundary; [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) cho direct role proof. Policy source cần so live metadata riêng.
- [Android Auto Backup](https://developer.android.com/identity/data/autobackup) cho backup/data extraction; cần kiểm tra merged release và actual restore.

Không mở thêm payment, admin portal, MFA cho mọi user, E2EE chat, pinning/attestation hoặc account deletion/export mới nếu threat/product contract chưa yêu cầu. Admin/operator identities vẫn cần MFA/least privilege theo platform policy; thay account/organization settings cần quyền riêng.
