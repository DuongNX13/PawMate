# Day 137 — Cross-role API/persistence: PARTIAL

Ngày 01/10/2026. Chưa ký early-security sign-off; không mở Day113/138.

## Kết quả đã kiểm chứng

| Gate/proof | Kết quả thực tế |
|---|---|
| Entry Day136 | PASS; gate SHA `370e19c1340141013392ec002609d7685db1f76042bf740a7b8c2d9c31e9dd30`, 9 dependency refs và 287 frozen files khớp |
| Protected source | 1.105 file không drift, fingerprint `4736b5b96ea42d81a1962fa3f63080b061298e223f3e6280bdbac48f1809089e`; không sửa production, schema, mobile, lockfile, router/flags hoặc gate cũ |
| Inventory mới | 65 route live × 5 actor contexts = 325 row; runtime inventory khớp source. Đây là lower-bound route/role inventory, không thay denominator resource-state |
| Local matrix hoàn tất r7 | 150 case PASS, 154 request, runner exit0; SQL/PostGIS và Redis thật, cleanup PASS |
| Local matrix mở rộng r9 | 223 assertion PASS, 229 request nhưng runner **exit1** ở oracle Redis cuối. Không chấp nhận cả run là PASS |
| Coverage quan sát r9 | 172/325 row có case target-enabled quan sát được; 153 row còn thiếu. Flag-off không được dùng thay target-enabled |
| Bốn DB suite bắt buộc | 4 suite / 10 test PASS / 0 skip trên PostgreSQL/PostGIS thật, chạy lại từng local run |
| Full backend regression mới | 53 suite, 443 test PASS, 10 conditional DB skip trong full command; cả 10 được chạy riêng với real DB, không claim skipped là PASS |
| Build / lint | Exit0 / exit0 |
| Coverage | Statements 82,98%; lines 83,03%; functions 87,57%; branches 68,25%. Không claim mọi metric ≥80% |
| Production dependency audit | `npm audit --omit=dev --json`: exit0, 0 vulnerability |
| Validator | 21 local test PASS; controlled mutation RED exit1 → final GREEN exit0 |
| Cleanup/integrity | 9/9 local runtime cleanup PASS; SQL fixture/cache readback 0; process/port/data cleanup; 1.197 file ổn định/hash khớp |

Các số từ D112/D134/D136 không được tái sử dụng làm kết quả test Day137.
API transport là Fastify inject qua production handler; không phải TCP/deployed
endpoint, runtime least-privilege credential hoặc proof TLS. DB/Redis thuộc run
riêng, không sử dụng dữ liệu người dùng. Không thực hiện mutation cloud.

## Những control đã quan sát

- Pet/Health/Reminder: ownership, caller-derived identity, rejected writes không
  thay DB/outbox, owner mutations và deleted-state read.
- Preferences: owner-scoped write, unknown owner field, stale CAS; hai request CAS
  đồng thời có một winner và một conflict, SQL version chỉ tăng một lần.
- Adoption: request/thread/participants/outbox cùng transaction; replay không
  thêm effect; listing owner không tự request listing của mình.
- Chat: outsider/hai shelter tách membership; non-enumerating 404; read state;
  hai request idempotent đồng thời tạo một message và một outbox event.
- Notification: caller-only collection, foreign read/dismiss 404, read-all và
  process-due scoped theo caller, dismissed-state không actionable.
- Rescue: draft owner/CAS, publish transaction; exact GPS được SQL readback ở
  private table nhưng không xuất hiện trong list/detail public của cả năm actor;
  8 route × 5 actor flag-off trả RESCUE_012, không DB/outbox effect.
- Auth/Redis: login thật, logout, revoked access/refresh đều bị reject. Oracle
  cuối về số **session active** chưa được device/runtime chạy lại sau sửa.

Proof mới trong r9 là observation trên source fingerprint đúng nhưng không được
dùng để nâng final run exit1 lên PASS. Hai media URL `example.invalid` là fixture
DB-only, **không** đại diện object Storage được upload/download thật.

## First failures và correction đã giữ

| Run | Phân loại/nguyên nhân | Correction theo source |
|---|---|---|
| r1 | TEST_CONFIG: production startup thiếu email adapter config | Đọc existing config secret-safe; không gọi email/provider |
| r2 | TEST_ISOLATION: DB4 để lại 3 outbox fixture | Giữ SQL readback, tạo DB API riêng empty; cả hai DB disposable được remove |
| r3 | TEST_DATA: fixture email shelter có uppercase | Normalize fixture email theo login contract |
| r4 | TEST_DATA: thiếu breed/color của CreatePetInput | Fixture typed, đầy đủ required fields |
| r5 | TEST_DATA: Vet lookup theo external_id nhưng fixture chỉ có UUID | Seed external_id đúng, không sửa repository |
| r6 | TEST_ORACLE: outsider Chat đòi403 thay404 | Contract requireParticipant/mapPersistenceError cố ý không enumerate thread |
| r8 | TEST_LIFECYCLE: đóng app flag-off làm disconnect process-singleton Redis client | Giữ hai app đến khi xong mọi request; không sửa production lifecycle |
| r9 | TEST_ORACLE: zcard phải0 sau logout | Source Lua giữ revoked tombstone đến TTL; sửa sang activeCount0 + revoked/TTL readback |

R9: sửa oracle đã typecheck exit0, **runtime retest NOT_RUN**. Không có product
defect được xác nhận trong scope đã chạy; điều này không đồng nghĩa toàn app đã
được security clearance. Mỗi first failure còn nguyên trong thư mục run tương ứng.

Budget tranche: **799/800 request**, tính mọi attempt, không chỉ run xanh. Dừng
thêm runtime case; không gia hạn im lặng. Integrity validator và cleanup không
được thay behavioral acceptance.

## Scope còn thiếu trước PASS

1. Retest oracle Redis cuối trên một continuation tranche được ghi rõ trước
   execution, cùng fingerprint/build inputs cuối; giữ r9 làm first failure.
2. Khóa expected/fixture/resource-state cho 153 route-role row còn thiếu và các
   state bổ sung của row đã observed. File remaining-route-role-rows liệt kê từng
   row; chưa có row thiếu nào được tự chuyển N/A.
3. Fresh private-object proof: member/nonmember, direct public path, membership
   revoke, private cache headers và cleanup object readback; không dùng DB-only
   URL hoặc mock làm object oracle. Không đổi bucket/policy/cloud schema.
4. Real integrated quota threshold/isolation và token scenarios còn thiếu; unit
   tests của full regression không thay bằng chứng Redis threshold/live effects.
5. Acceptance pack cuối PASS và early-security sign-off; khi đó mới đủ entry
   Day113 (vẫn cần D112), không tự bắt đầu Day113/138 trong task hiện tại.

## Delta checklist Day113–126

- Thay UI/route binding không được làm mất auth, ownership, CAS, idempotency hoặc
  server feature flags. New CTA phải map rõ endpoint/role/state.
- Media producer/consumer mới phải giữ private proxy path, membership check,
  cache policy và object key/purpose; invalidate proof nếu thay storage policy.
- GPS/contact phải tiếp tục private/public projection; screenshot không thay
  API-byte/SQL proof.
- Thay session/storage/caching cần rerun logout/revoke, A→B isolation, offline/
  late-response và cleanup; device proof thuộc lane mobile tương ứng.
- Hash/source/config delta phải được reconcile tại D138/147. Không giữ green cũ
  nếu thay control được proof bảo vệ. Scope D113–126 không bị thay bằng security.

## Artifact và lệnh

- [Entry contract](<D:/My Playground/PawMate/output-evidence/security/day137/d137-entry-20261001-r1/contract.json>).
- [Regression commands/result](<D:/My Playground/PawMate/output-evidence/security/day137/d137-regression-20261001-r1/regression.json>).
- [Runtime r7](<D:/My Playground/PawMate/output-evidence/security/day137/d137-local-20261001-r7/cross-role-results.json>) và [r9 first failure](<D:/My Playground/PawMate/output-evidence/security/day137/d137-local-20261001-r9/first-failure.json>); r1…r9 được giữ trong evidence root Day137.
- [Closure disposition](<D:/My Playground/PawMate/output-evidence/security/day137/d137-tranche-closure-20261001-r1/disposition.json>) và [remaining rows](<D:/My Playground/PawMate/output-evidence/security/day137/d137-tranche-closure-20261001-r1/remaining-route-role-rows.json>).
- `Invoke-Day137LocalMatrix.ps1 -RunId …`: r7 exit0; r9 exit1.
- `node scripts/qa/day137/run-day137-regression.mjs …`: exit0.
- Final-check wrapper exit1 vì lexical PII scan cần review; flag duy nhất là email
  literal của unit fixture Day103 trong Jest test title. Resolution riêng có
  source hash, raw scan giữ nguyên; không đọc hoặc upload dữ liệu người dùng.
- `node scripts/qa/day137/close-day137-tranche.mjs`: exit0 cho disposition PARTIAL,
  cleanup/provenance/integrity; **không** mang nghĩa Day137 PASS.
- TypeScript harness typecheck exit0; LSP không installed. Không cài toolchain.

Không có CI/deployment, mobile/iOS/accessibility hoặc complexity scanner mới
được chạy trong lane test backend này. Chưa merge/commit/push.

## Rule retrospective

Friction chính thuộc fixture/oracle setup, không phải tám product bug: required
DTO fields, external identifier, membership error code, shared-client lifecycle
và active-vs-indexed session. Trước tranche tiếp theo cần contract/typecheck
preflight theo nguồn và budget tổng trước boot. Rule về first failure, bounded
correction, exit code, counterfactual, shared budget đã tồn tại trong AGENTS;
không thêm rule/memory trùng hoặc permanent change chưa được duyệt.
