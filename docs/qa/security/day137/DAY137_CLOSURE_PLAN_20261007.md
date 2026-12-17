# Day 137 — Kế hoạch đóng toàn bộ gate

Trạng thái tài liệu: **APPROVED / EXECUTING — người dùng yêu cầu “thực thi kế hoạch”**. Ngày: 07/10/2026. Đây không phải chứng nhận các phase đã PASS.

Mục tiêu: hoàn tất D137-T01…T05 và D137-V01…V04 theo roadmap, ký early-security gate và bàn giao điều kiện vào D113. Kế hoạch bao gồm cả 20 baseline còn thiếu, state/privacy, quality và nghiệm thu cuối. Các gate/budget/bằng chứng R13–R27 giữ nguyên lịch sử.

## 1. Baseline đã đối chiếu

| Hạng mục | Hiện trạng có bằng chứng | Điều kiện cần đóng |
|---|---|---|
| Canonical baseline | 305/325; 20 chưa nghiệm thu | 325/325 hợp lệ với source cuối |
| 20 ca còn thiếu | C011/C053/C054/C060, mỗi nhóm 5 role | 15 ca Auth/media + 5 ca review photo, đủ response và effect oracle |
| State obligations | 59: 9 native candidates, 44 recipe-bound chưa acceptance, 6 thiếu native | 59/59 được kiểm tra theo đúng predicate/role/state/field/effect |
| Harness ảnh R27 | Thiếu budget/closer/tests; strict noEmit exit2; oracle R23/ID R27 lệch | Một bộ chạy hoàn chỉnh, local preflight/negative controls đạt |
| Complexity | 35 vi phạm/15 file, max62 | Không còn hàm vượt ngưỡng10 trong phạm vi mandatory |
| Coverage | Historical lines83.45%, branches69.13%; scope/metric chưa chốt | Policy rõ và coverage trên source cuối, gồm DB-active execution |
| Privacy/sign-off | Current public-path bypass, full sign-off/delta còn thiếu | Native proof, early-security sign-off, delta checklist D113–126 |
| Review | Reviewer gần nhất dừng do credits, chưa có report | Review độc lập hoàn tất; findings có disposition/evidence |

Nguồn: gate R27; roadmap mục Day137; R25 state/quality reconciliation. Những con số lịch sử không tự động được giữ PASS khi source liên quan thay đổi.

## 2. Cách tổ chức để kết thúc được

- Coordinator trực tiếp hoàn thiện implementation; review độc lập không phải dependency của việc viết/sửa/test local. Credits của worker không làm dừng phần coordinator có thể làm.
- Giữ provider R26 và photo R27 làm hai lane của một entrypoint nghiệm thu; hoàn thiện trên các file đang có trước khi freeze. Không nhân bản toàn bộ harness thành nhiều phiên bản mới cho mỗi lỗi.
- Tái sử dụng helper đã kiểm chứng. Chỉ thêm module còn thiếu, orchestrator và validator thật sự cần thiết. Snapshot trước sửa giữ khả năng rollback mà không phải clone cả bộ code.
- Hoàn tất production refactor, tests và source manifest cuối trước lượt cloud nghiệm thu. Các runner nhận cùng source manifest qua tham số; bỏ phụ thuộc cứng vào manifest R13 trong luồng mới, vẫn giữ nguyên file lịch sử.
- Các phase có điều kiện ra cụ thể. Tiến độ đo bằng requirement được đóng và code/test sẵn sàng, không đo bằng số report hoặc version mới.
- Quyền test synthetic fixtures trên project đã nêu được kế thừa theo phạm vi đã duyệt. Không hỏi lại cho sửa local/review/kiểm tra có sẵn. Sau khi toàn bộ local work sẵn sàng mới chốt một lần phần quyền/cap thực sự còn thiếu; không giả lập approval và không tái mở budget đã đóng.

## 3. Các phase thực thi

### W0 — Khóa toàn bộ công việc và phạm vi thay đổi, 30–45 phút

1. Đối chiếu routes/roles/flags hiện tại với 325 baseline và 59 state obligations. Giữ nguyên ID; phát hiện route mới phải đưa vào delta rõ ràng, không bỏ để giữ con số đẹp.
2. Ghi `D137-quality-closure-deviation` trong ledger trước production edit: TEST scope gốc, behavior-preserving refactor, exact allowlist, working-content backup, rollback, affected tests/oracles. Giữ API/DTO/status/error/auth/flags/schema/lockfile.
3. Chốt coverage mục tiêu của kế hoạch: lines/statements/functions/branches đều ≥80% trên executable `backend/src`, kể cả file chưa được test chạm tới. Exclusion chỉ cho declarations/generated code thực sự; không exclude business logic để đạt số. Đây là lựa chọn triển khai bảo thủ nhằm đóng ambiguity, không diễn giải rằng gate lịch sử đã nêu rõ cả bốn metric.
4. Mỗi requirement có owner, oracle, nguồn, dependency và trạng thái rõ. 325 baseline và 59 obligations là hai trục kiểm tra; không cộng máy móc thành 384 test độc lập.

**Ra W0:** inventory và deviation đủ; không còn câu hỏi nội bộ nào cần người dùng quyết định để tiếp tục local implementation.

### W1 — Hoàn thiện harness một lần, 1.5–2.5 giờ

1. Hoàn thiện `day137-review-photo-budget-r27.mjs`, `close-day137-review-photo-r27.mjs` và hai suite test cho photo oracle/20-binding validator.
2. Sửa strict compile diagnostics, thống nhất R27 case IDs, packet schema, roles, nguồn/checkpoint/hash và dependency imports.
3. Parameterize source manifest, run ID, evidence root và deadline. Một parent contract điều phối hai lane; child deadline không vượt parent. Preflight chạy trước khi mở runtime/provider clock; clock execution bao gồm setup, actions, cleanup, validate và freeze.
4. Closer chạy ngay trong runner khi actions/cleanup xong. Lưu first-failure và raw exit; không để closure thành thao tác thủ công vào cuối buổi.
5. Chứng minh guard/budget/authority failure chặn dispatch tiếp theo; cleanup chỉ được dùng quyền và phần ngân sách đã dành riêng. Recoverable cleanup failure không bỏ sót fixture còn lại. Watchdog xác minh PID/start time/executable/run path.
6. Local controls: valid packet; thiếu/trùng role/case; sai source/producer/checkpoint; DTO/SQL/Redis sai; failed cleanup; hết budget; late closure; wrong project/key; packet R23 cũ; native command nonzero. Test một positive hoàn chỉnh trước các negative controls.
7. Kiểm tra installed SDK qua fake transport, không gọi cloud. Bug-fix regression có counterfactual RED/GREEN; extraction thuần túy có equivalence tests.

**Ra W1:** compile/parser/focused tests PASS; một dry-run chứng minh orchestration đi hết tới closer; pending authority chặn trước service/provider. Syntax-only không đủ.

### W2 — Đóng quality defects trên production, 4–8 giờ

Refactor theo nhóm, giữ hành vi và chạy affected tests ngay sau từng nhóm:

1. Media sanitizer/storage + location privacy.
2. Rescue read/write/media services + Prisma persistence.
3. Auth service + distributed quota/Redis quota store.
4. Pet/Health/Vet services.
5. App wiring + environment validation, sau đó full backend regression.

Exact existing-file allowlist nằm ở mục 6. Helper mới phải được ghi cụ thể trước tạo. Thay đổi không giữ được behavior là product defect riêng trong deviation, có reproduction và regression, không lẫn vào extraction.

**Ra W2:** complexity ≤10/function theo phép đo hiện hành, 0 violation; affected equivalence/native tests đạt; không thay API/schema/flags ngoài deviation đã ghi. Nếu scope code tác động rộng, toàn bộ baseline/state tương ứng phải chạy lại trên source mới.

### W3 — Đóng 59 state obligations và privacy oracles, 2–4 giờ

1. Đọc từng row trong R25 reconciliation. Với 44 recipe-bound rows, bổ sung assertion thực tế và binding vào owner/state/field/effect; recipe tồn tại không đủ PASS.
2. Chạy lại 9 native journeys trên source cuối nếu bị tác động; tái sử dụng chỉ khi tất cả code/test/config/dependency inputs liên quan tương đương và không cần live freshness.
3. Bổ sung sáu nhóm thiếu: private media `staging`, `verified`, `expired`, `direct_public_bypass`, `cleaned`; Auth `provider_verified` gồm verify/replay và side effects tương ứng.
4. Oracle bắt buộc theo từng journey: DB/outbox/object/Redis trước-sau; deny không ghi/không leak; quota charge/TTL đúng; transaction atomicity; idempotency/race; membership revoke; exact GPS/public projection; server flag-off direct API.
5. Với private media, thử đường public trực tiếp trên object synthetic thực; HTTP status, response bytes/headers và trạng thái object phải đủ kết luận. Không dùng mock URL hoặc lỗi double-slash của harness làm privacy PASS.
6. Các state dùng cloud được chuẩn bị ở đây bằng deterministic controls rồi thực thi ở W5, có ID/oracle riêng. Có thể dùng cùng fixture để giảm traffic nếu preconditions và independent assertions vẫn rõ; không nhân một observation thành nhiều ca độc lập.

**Ra W3 local:** toàn59row có executable recipe/oracle; local-required state proof PASS; cloud-required rows được đưa rõ vào W5, chưa đánh dấu PASS.

### W4 — Khóa source cuối và chạy regression tích hợp, 1–2 giờ

1. Build, lint, focused harness tests và full backend tests.
2. Chạy bốn mandatory DB suites trên PostgreSQL/PostGIS thật, Redis thật, không skip. Đối chiếu full test names; không cộng count để che pending test khác.
3. Thu/merge coverage đúng source giữa các lượt DB-active nếu cần; validator enforce cả bốn metric và scope W0. Thiếu coverage thì thêm test hành vi, không sửa ngưỡng sau khi thấy số.
4. Refresh dependency audit và triage Critical/High; kiểm tra runtime readiness. Dependency fix, nếu cần, phải có phạm vi/rollback/regression riêng trước source freeze cuối.
5. Tạo source/build fingerprint mới gồm code/tests/config/lockfile/toolchain/harness; ghi delta so với R13/R27. Không giữ hard-coded yêu cầu đúng1107 file nếu có helper mới.
6. Revalidate hoặc chạy lại 305 baseline trước theo impact; `app.ts`/env thay đổi làm phạm vi ảnh hưởng rộng nên kế hoạch mặc định chạy toàn bộ local baseline trên build cuối. Evidence cũ giữ làm lịch sử.
7. Review độc lập packet source/harness đã hoàn thiện; reviewer nhận original requirements/raw artifacts, context mới. Capacity unavailable thì tiếp tục các việc local còn lại; chỉ final acceptance và lane yêu cầu review phải chờ report.

**Ra W4:** code/harness frozen, local gates đạt, route/role/state matrix không thiếu, scoped review không còn finding ngăn execution; cloud contract được dry-run tính đủ mọi call/fixture/cleanup.

### W5 — Nghiệm thu cloud trên build cuối, khoảng 1–2 giờ khi prerequisites sẵn sàng

1. Kiểm tra project `qeoowayxfqyhfcgnrfnv`, exact fixture ownership, secret-safe config và quyền đã có. Chỉ giữ pending phần thật sự vượt phạm vi/cap đã được duyệt.
2. Chạy15 baseline C011/C053/C054 rồi5 baseline C060. Bộ20 hiện dự kiến tối đa55cloud/120local API/5no-emailAuth/6owned image keys; con số này chỉ bao phủ20baseline.
3. Sáu state boundary và private-public-path proof được hợp vào cùng final campaign. Tính additional calls từ recipe/SDK dry-run ở W4 và khóa **một tổng cap chung** trước dispatch; không tự áp55 cho cả Day hoặc âm thầm tách budget để tăng traffic.
4. Mỗi ca có actual status/fields, caller/role, DB/Redis/object effects, timestamps, source/harness hash. Expected result chốt từ requirement/native contract trước khi thấy actual.
5. Cleanup exact-owned fixtures và readback ngay từng lane; freeze trước deadline. Không xóa dữ liệu có sẵn, không đổi policy/bucket để làm test xanh.
6. Một correction có bằng chứng cho mỗi failure class trong cap còn lại. Product fix làm đổi source phải chạy lại affected regression và case bị invalidated; không restart toàn bộ campaign khi các proof độc lập vẫn hợp lệ. Same failure tái diễn thì kết luận nguyên nhân và dừng nhánh, không đổi framework/driver hoặc lặp vô hạn.

**Ra W5:** 325/325 baseline và59/59 state obligations đủ final-source proof, toàn bộ cloud/runtime/fixture cleanup hợp lệ. Nếu thiếu, ghi đúng ID/predicate/effect thiếu; không mở một vòng discovery chung mới.

### W6 — Ký Day137 và bàn giao, 1–2 giờ

1. Validator acceptance kiểm tra đủ matrix, identity, positive/negative oracles, raw command exits, fields/effects/privacy và zero mandatory skip.
2. Validator cleanup/provenance kiểm tra fixture DB/Redis/Auth/Storage, settings/process ownership, artifact stability/hash/byte count; độc lập với acceptance.
3. Review cuối chỉ kiểm final delta và bằng chứng nghiệm thu; đóng findings có evidence. Không biến self-review thành independent review khi reviewer thiếu.
4. Hoàn tất early-security sign-off và delta checklist D113–126: control nào phải revalidate khi UI/router/auth/media/persistence đổi.
5. Cập nhật duy nhất final report/gate, ledger và roadmap, giữ lịch sử failures. Gate Day137 PASS chỉ khi tất cả điều kiện mục7 đạt.

**Ra W6:** Day137 PASS. Theo roadmap, bước kế là **D113–126**; D138 chỉ có entry sau D137 vàD126 PASS.

## 4. Ước lượng và điều kiện dừng

Khoảng **11–21 giờ làm việc tập trung, tương đương 2–3 ngày**, dựa trên35vi phạm production và phần state/coverage còn thiếu; đây là ước lượng, không phải cam kết PASS. Thời gian chờ provider/credits hoặc product defect mới được báo riêng.

Local preparation không tiêu thụ lại clock/budget của provider run đã đóng. Mỗi execution envelope có clock và cap rõ khi sẵn sàng chạy, cleanup nằm trong cùng envelope. Nếu không còn đủ cleanup reserve thì không dispatch ca mới.

Chỉ chờ người dùng/external khi thiếu quyền thực sự, credentials/capacity cần cho gate, phát sinh thay đổi nghiệp vụ hoặc risk ngoài scope. Thiếu module, compile lỗi, selector/ID/schema mismatch và ordinary implementation choices do coordinator tự hoàn thiện.

## 5. Deliverables tối thiểu

- Một entrypoint điều phối các runner hiện có; source manifest/run/config qua tham số thống nhất.
- Matrix325baseline +59state obligations với trạng thái/evidence từngrow.
- Final code quality/build/test/DB-active coverage/dependency audit outputs.
- Native provider/privacy proof và cleanup/provenance manifest.
- Independent review disposition, early-security sign-off, D113–126 delta checklist.
- Một final report và final gate; checkpoint chỉ khi thực sự cần handoff/compaction.

## 6. Exact production allowlist đã có bằng chứng complexity

Các path dưới `backend/`: `src/app.ts`; `src/config/env.ts`; `src/infrastructure/rescue-media-sanitizer.ts`; `src/infrastructure/rescue-media-storage.ts`; `src/services/rescue/rescue-media-service.ts`; `src/services/rescue/rescue-read-service.ts`; `src/services/rescue/rescue-write-service.ts`; `src/services/rescue/rescue-location-privacy.ts`; `src/features/rescue/persistence/prisma-rescue-repository.ts`; `src/security/distributed-action-quota.ts`; `src/security/redis-action-quota-store.ts`; `src/services/auth/auth-service.ts`; `src/services/health/health-record-service.ts`; `src/services/pets/pet-service.ts`; `src/services/vets/vet-service.ts`.

Line spans và affected test mapping: `output-evidence/security/day137/d137-quality-reconciliation-20261006-r25/reconciliation.md`. Đọc exact current span/callers trước edit vì line có thể đổi. Working tree bẩn được snapshot theo content, không rollback bằng HEAD đơn lẻ.

## 7. Definition of Done

- Full applicable325baseline và59obligations đạt trên source cuối; route delta được reconcile.
- Bốn mandatory DB suites chạy thật; không required skip; effects/rollback/atomicity được chứng minh.
- Private public-path/GPS/flag/auth/quota/media proofs đạt; không P0/P1/Critical/High chưa xử lý.
- Build/lint/tests/complexity/coverage/audit đạt policy đã khóa; native exits và environment được lưu.
- Independent review hoàn tất; cleanup/provenance và acceptance đều PASS.
- Early-security sign-off/delta checklist đầy đủ; finalgate/ledger/roadmap nhất quán.

## Nguồn đã đọc để lập kế hoạch

- `docs/management/gates/D137-SECURITY-PROGRESS-20261007-R27.json`.
- `docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md`, Day137–138.
- `docs/qa/security/day137/DAY137_CONTINUATION_20261006_R25.md`.
- `output-evidence/security/day137/d137-state-reconciliation-20261006-r25/report.md`.
- `output-evidence/security/day137/d137-quality-reconciliation-20261006-r25/reconciliation.md`.
- `backend/jest.config.cjs`, `backend/package.json`, checkpoint R27.
