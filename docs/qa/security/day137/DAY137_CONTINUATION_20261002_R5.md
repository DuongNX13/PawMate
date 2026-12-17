# Day 137 — Nghiệm thu R5, 02-10-2026

**Quyết định: PARTIAL; chưa ký exit gate và chưa mở D113/D138.** Lượt này chỉ sửa harness/kiểm chứng evidence local, runtime/API/cloud calls **0**, remote fixture writes **0**. Không đổi backend, Flutter, schema, policy, bucket, lockfile hoặc gate lịch sử.

## Kết quả mới đã kiểm chứng

| Hạng mục | Kết quả | Giới hạn |
|---|---|---|
| Aggregate mới R5 | 688 assertion executions, 179 field assertions | Có ca lặp giữa các run; không phải 688 yêu cầu duy nhất hoặc full state coverage |
| Baseline route × role | 325/325 status-compatible, không còn 10 positive status gaps | 0 baseline row có explicit complete field/state binding trong schema R6; không suy tất cả hành vi chưa chạy |
| Revoked bearer | 184/184 requirements bound, IDs duy nhất | Chỉ revoked subset |
| Rescue flags OFF | 40/40 bound vào error RESCUE_012 và fresh unchanged SQL | Retrospective binding của 40 quan sát thật, không tạo thêm 40 execution |
| Harness regression cuối | 183 PASS /0 FAIL /0 skip, native exit0 | Pure/local artifact tests, không fresh product execution |
| Coverage mới | 96,60% lines; 94,70% branches; 96,88% functions | Chỉ ba module aggregate/inventory/strict validator, không toàn backend |
| Integrity/cleanup | Revalidate 265 provider files +414 prior files +1105 protected files | Readback cloud/cleanup được giữ từ tranche trước, không claim fresh remote readback |

Raw r20 giữ nguyên whole-run FAIL_TEST_DEFECT: Auth 10 PASS/25 fields là scoped subset, không đổi full runner exit1. R21 whole-run exit0 với 102 PASS/18 fields. Auth fixture5 và physical objects2 đã dùng hết và cleanup/readback0 trong tranche trước. Envelope provider199 requests =121 runtime +78 cloud, cleanup26 là subset; đã CLOSED/FROZEN, không reuse/reset.

## Các lỗi harness và evidence được xử lý

1. **B05 — optional field inventory:** bản aggregate cũ chỉ đặc cách r11 có missing artifact với zero fields, rồi lỗi r18. Bản mới đọc declared inventory trước; chỉ nhận file vắng khi prior verified count=0, còn count>0 bắt buộc có file và exact IDs/values/run. Controlled legacy RED exit1 → GREEN exit0; giữ cả hai failure cũ, không sửa/chạy lại closed script.
2. **F3 — matching-but-wrong expectation:** strict validator mới lấy expected từ frozen fixture/literal contract; actual phải khớp projection của response/independent SQL/object, không chỉ tự khai expected==actual. Counterfactual owner expected/actual cùng sai RED1 → GREEN0. Không đóng các product-state gaps bằng synthetic tests.
3. **F3-R5-01 — concrete resource identity:** focused review phát hiện projection `/pets/unrelated-resource` vẫn khớp template `/pets/:id` của observation `/pets/synthetic`. Một correction: method và concrete URL phải khớp chính xác, giữ query; case identity không được trống. Replay exact first-reviewed validator body, chỉ đổi module-import transport, RED1 → final GREEN0. First-reviewed files và report giữ nguyên.

Entrypoint/producer giới hạn: fixture/contract/producer basis phải được chọn từ preflight độc lập; hash labels tự khai không chứng minh live SQL đã chạy. R6 hiện chưa có expectation fixture/projection schema mới nên strict completion vẫn PARTIAL. Không có positive disk-backed full acceptance pack được dựng trong lượt này.

## Review độc lập và disposition

Reviewer `/root/day137_acceptance_review`, cùng model nhưng fresh context ở vòng R4, không kế thừa hội thoại triển khai; focused follow-ups chỉ giữ context review. R4 review tối đa15 calls/12 phút; re-review R5 tối đa6 calls/5 phút; correction review tối đa4 calls/4 phút. Tất cả zero runtime/cloud; không reviewer sửa artifact hoặc delegate.

- F1 — full applicable state/field contract: **ACCEPTED / OPEN**. Draft R6 có549 rows (325 baseline +184 revoked +40 flags), tám family với59 named states chưa đủ concrete applicability/recipes. Không biến family names thành test denominator hoặc lấy Cartesian product máy móc.
- F2 — Health/Reminder persisted values: **ACCEPTED / OPEN**. Response title và changed table hash chưa chứng minh đúng row/value/parent/creator được lưu.
- F3 — owner expectation self-consistency: **RESOLVED scope hẹp theo focused review**; chưa đồng nghĩa full Day137 completion.
- F3-R5-01 — concrete projection identity: **RESOLVED trong scope correction theo focused re-review**; different-resource, query mismatch và empty case identity bị từ chối. Fresh reviewer tests30/30, native exit0; không có material finding mới trong scope hẹp này.
- Branch80: review bác bỏ việc dùng metric historical branches68,25% làm hard gate riêng Day137 khi chưa có authority chỉ định metric. Không sửa số lịch sử thành PASS, không miễn coverage chung trước merge. Fresh line coverage của scoped new harness đạt trên80; full backend coverage không chạy lại vì production/lockfile không đổi.

Original reports không bị rewrite để tạo verdict mong muốn. Không có production vulnerability mới được kết luận từ các harness proof gaps.

## Proof còn thiếu để Day137 PASS

1. Reconcile applicability từ source cho baseline/state families, khóa concrete fixture/expected field/effect recipes trước execution. Bind các raw observations còn dùng được; không bắt buộc rerun tất cả325 chỉ vì schema cũ thiếu requirementId.
2. Health update: independent SELECT theo đúng recordId, xác minh title=`Updated checkup`, pet_id/created_by_user_id đúng fixture và deleted_at=null. Không dùng changed whole-table hash thay exact row.
3. Reminder update/snooze/done: independent SELECT theo reminderId, title/status/snoozed_until đúng từng request; owner/parent giữ nguyên và side effects đúng state contract.
4. Hoàn thiện remaining state/effect bindings, atomicity/rollback và D113–126 delta checklist; qua strict disk-backed validator với raw command/projection/source provenance. Bốn DB suites/10 tests không skip đã thực sự chạy ở các run trước, nhưng không tự chứng minh exhaustive full matrix.
5. Chỉ ký full acceptance khi các rows áp dụng đều có proof, no P0/P1/Critical/High và cleanup/readback đầy đủ. Không mở Day mới để né missing proof.

Hai SQL recipes cụ thể và toàn bộ59 named-state audit nằm trong `state-family-gap-audit.json`; chỉ là gap/recipe artifact, **không phải testcase execution**. Next runtime lane phải có envelope/allowlist riêng; lượt local này không mở service/DB hoặc tiêu quota cloud đã đóng.

## Lệnh và giới hạn kiểm tra

- `node scripts/qa/day137/run-day137-acceptance-local-r5.mjs`: exit0; inventory RED1/GREEN0, aggregate tests và exact summary schema.
- `node scripts/qa/day137/run-day137-completion-r5.mjs`: exit0; initial completion RED1/GREEN0,179 tests.
- `node scripts/qa/day137/run-day137-local-regression-final-r5.mjs`: exit0;180 tests, full frozen aggregate exercise, gap audit.
- `node scripts/qa/day137/run-day137-identity-correction-r5.mjs`: exit0; exact first-reviewed source replay RED1, final183 tests GREEN0, coverage mới96,60% lines.
- Final handoff validator kiểm exact keys/types, hashes, references, bounded scope và clickable links; `PASS_HANDOFF_INTEGRITY_ONLY` không thay `PARTIAL` của Day137.
- Không fresh backend build/full integration/remote audit trong local lane. Không dependency/toolchain change; LSP TypeScript không cài sẵn nên editor diagnostics unavailable; Node test/parse proof được giữ, không cài LSP để che thiếu công cụ.

Retrospective: oracle độc lập và exact identity đã nằm trong rule hiện có. Chuyển hai lỗi đã gặp thành deterministic negative controls ở harness; không thêm permanent rule trùng lặp.

## Artifacts

- [Local evidence](<D:/My Playground/PawMate/output-evidence/security/day137/d137-acceptance-local-20261002-r1/summary.json>)
- [State/field gap audit](<D:/My Playground/PawMate/output-evidence/security/day137/d137-acceptance-local-20261002-r1/state-family-gap-audit.json>)
- [Independent R4 review](<D:/My Playground/PawMate/output-evidence/security/day137/d137-independent-acceptance-20261002-r1/report.md>)
- [Focused R5 review](<D:/My Playground/PawMate/output-evidence/security/day137/d137-independent-acceptance-20261002-r1/focused-r5.md>)
- [Correction re-review](<D:/My Playground/PawMate/output-evidence/security/day137/d137-independent-acceptance-20261002-r1/focused-r5-correction.md>)
- [Final local regression](<D:/My Playground/PawMate/output-evidence/security/day137/d137-acceptance-local-20261002-r1/identity-correction-validation.json>)
