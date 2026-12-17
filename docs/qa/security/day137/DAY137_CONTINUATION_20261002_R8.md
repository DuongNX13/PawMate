# Day137 — R7/R8 closure, 02/10/2026

## Kết quả

Day137 vẫn **PARTIAL / IN_PROGRESS**, chưa đạt exit gate. Đã đóng Preferences và public/readiness/callback; baseline có bằng chứng field/effect cụ thể tăng từ 65 lên **105/325**, còn **220** cần reconcile/bind. Đây không phải claim rằng 220 ca chưa từng chạy.

| Slice | Runtime distinct recipes | Requests | Assertions | DB integration | Cleanup |
|---|---:|---:|---:|---|---|
| Preferences R7 | 70/70 PASS | 84/200 | 1424, thêm 48 safe error projections | 4 suites / 10 tests PASS, 0 skip | SQL/Redis 0; 6/6 owned cleanup |
| Public R8 | 30/30 PASS | 34/80 | 370 | 4 suites / 10 tests PASS, 0 skip | SQL/Redis 0; 6/6 owned cleanup |

Các lượt chạy dùng production handlers, PostgreSQL/PostGIS và Redis thật, fixture tổng hợp tại DB disposable do lane sở hữu. HTTP transport là Fastify.inject; SQL oracle là psql subprocess độc lập. Không gọi provider/cloud, không đổi production/schema/mobile/flags/config/lockfile. Source fingerprint giữ `4736b5b96ea42d81a1962fa3f63080b061298e223f3e6280bdbac48f1809089e`.

Preferences chứng minh defaults, cập nhật, CAS/version, strict foreign-body/invalid input, xung đột concurrent và không đổi row ngoài caller/outbox. Public chứng minh payload health/readiness, generic callback HTML, query độc hại không được phản chiếu và zero SQL effect. Không chứng minh JavaScript callback trong browser hoặc degraded-readiness bằng các ca public này.

## Validator defect đã đóng

Hai defect riêng của persistence validator được sửa trong phiên bản mới, không sửa bằng chứng cũ: liên kết SQL UUID/fixture và coherent HTTP metadata/fixture. Reviewer `/root/day137_persistence_review_r6`, cùng model với context reviewer cách ly ban đầu, đã xác minh **35/35 controls**, native exit **0**; verdict NO MATERIAL FINDINGS trong phạm vi correction. Lượt mất async handle INCONCLUSIVE và các first-failure trước giữ nguyên. Report: `DAY137_FINAL_VALIDATOR_HTTP_RECOVERY_R7B.md`.

Local Preferences tests **14 PASS, 0 skip**; scoped helper/validator coverage 96.84% lines / 90.96% branches. Public final tests **10 PASS, 0 skip**, scoped coverage 100% lines / 96.67% branches. Public SQL supplement có counterfactual coherent-prefix/table-set: validator cũ chấp nhận mutation, exact schema association từ chối; positive pack thật vẫn được chấp nhận. Không dùng coverage này đại diện toàn backend.

## Provenance và giới hạn

- R7 freeze: 213 files; R8 freeze: 134 files, second hash read PASS.
- 1105 protected files và lịch sử R6/R7 được rehash; không thay source hay gate cũ.
- Envelopes R6, R7, R8 đều CLOSED_FROZEN, giữ original clock/counter, không reset. Cloud/model-evaluation calls mới: 0.
- Run-owned PostgreSQL/Redis process/ports dừng, data xóa sau readback. Raw JWT/Supabase secret pattern scan 0; không claim comprehensive PII audit.
- Không chạy lại full build/lint/full backend coverage/dependency audit trong test-only slices này. Historical dependency audit Day135 và full backend coverage không được trình bày như kiểm chứng mới. LSP TypeScript không có; dùng focused tsc/native tests, không cài toolchain.

Raw anchors: `output-evidence/security/day137/d137-preferences-20261002-r7/` và `d137-public-20261002-r8/`: acceptance, canonical-bindings, remaining-queue, cleanup-provenance, envelope-closure, evidence-manifest, freeze-validation. Runtime: `d137-local-prefs-20261002-r7/` và `d137-local-public-20261002-r8/`.

## Còn thiếu / bước tiếp theo

Full applicable state/field/effect contract và early-security signoff/delta vẫn OPEN. Remaining baseline: Adoption Chat20, Adoption25, Auth35, Notifications25, Pets20, Rescue50, Vets45. Phải reuse proof hợp lệ, chỉ chạy phần thực sự thiếu; không biến status-only observations hoặc cùng một event thành nhiều PASS.

Tiếp theo reconcile Notifications với caller-owned rows, due-reminder effects, dismissed/read/pagination states và idempotency. Chỉ sau Day137 PASS mới kiểm entry Day113. Thứ tự roadmap: D112 → D130–137 → D113–126 → D138–147 → D127–129; D138 cần D137 và D126 PASS. Không mở Day mới trong lượt này.

Rule retrospective: defects là thiếu exact source/fixture/query association ở evidence validator. Đã đưa deterministic counterfactual/positive controls vào harness; trùng rule proof/counterfactual hiện có, không thêm permanent rule.
