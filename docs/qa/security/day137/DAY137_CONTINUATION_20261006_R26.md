# Day 137 — R26: sửa cleanup harness, kiểm chứng PID và bàn giao có giới hạn

## Kết quả

**Day 137 vẫn BLOCKED, 305/325 canonical bindings, còn 20; chưa mở Day tiếp theo.** R26 đã sửa lỗi cleanup được tái hiện và kiểm chứng bằng regression đỏ/xanh. Đây là hoàn thành phần sửa local, **không phải nghiệm thu provider hoặc toàn Day**. Không có cloud/API/model-evaluation calls, không khởi động service, không sửa production, không reset campaign đã đóng.

## Lỗi đã xác nhận và bản sửa

R25 đặt toàn bộ cleanup trong một khối try: lỗi SDK ở fixture Auth đầu tiên làm bỏ qua các fixture phía sau. Test trích đúng block cũ cho **RED exit 1** với oracle tất cả năm resource phải được thử; helper R26 **GREEN 17 tests, 0 fail/skip**, coverage helper lines/functions 100%, branches 91,89%. Helper chỉ dùng ledger owned, không discovery/retry; giữ lỗi và verdict BLOCKED, vẫn thử resource còn lại khi lỗi SDK recoverable. Guard, ownership, hết budget hoặc mất quyền phải dừng ngay.

Producer R26 giữ lỗi pre-dispatch trong latch ở cleanup để SDK không che lỗi guard/budget thành lỗi có vẻ recoverable. Counterfactual bỏ latch **RED exit 1 (Missing expected exception)**; bản sửa GREEN. Ordinary-budget failure không chặn reserve cleanup hợp lệ. Cap 13 cleanup không tăng; trường hợp cần hơn cap vẫn BLOCKED, không tự nới hoặc bỏ readback để lấy xanh.

## PID/watchdog: phân biệt proof và giả thuyết

Probe legacy không tái hiện được child sống sót sau stop wrapper, nên **không claim orphan defect đã xác nhận hoặc đã sửa**. First failure log reader Windows đang khóa file được giữ; một correction dùng shared FileStream, output mới và exact PID/start/exe/cmd cleanup. Legacy corrected probe kết thúc với giả thuyết không chứng minh được, cleanup owned hai PID không còn process.

Direct Node `--import` loader đã chứng minh PID launcher là PID fixture, stop đúng identity và không còn fixture sau đó; runner main producer dùng cách này như hardening identity. Proof chỉ trên fixture local inert, không đại diện mọi producer/native run. Initial cleanup chỉ biết wrapper không được nâng thành đầy đủ child-cleanup proof. Không có listener/network/service trong probe.

## Kiểm tra thực tế

- **99 local tests PASS, 0 fail/skip**, bao gồm cleanup, fetch-latch, authority/identity, terminal budget và timestamp integration. Command/exit/stdout/stderr từng bước được giữ riêng.
- TypeScript noEmit exit 0; PowerShell parse exit 0.
- Preflight thật với contract pending exit 1 `FRESH_AUTHORITY_REQUIRED`; không có clock/request-budget/runtime mới. Đây là guard đúng, không phải provider FAIL.
- **1.107 protected source entries không đổi**, fingerprint `a4e523ba131b824ef6ae1a2619e13b677acc847ec6a2e7330273ad813959731a`.
- Không chạy full backend build/coverage/online dependency audit trong R26. R25 compile proof và quality reconciliation giữ nguyên; không dùng focused tests làm full quality acceptance.

First failure của latch-test extraction thiếu binding runId được giữ. Lệnh shell ban đầu chạy typecheck sau test nên final exit 0 không chứng minh test exit; không tính nó là PASS hoặc regression RED. Sau correction, validator chạy từng process riêng và giữ authoritative exits.

## Independent review chưa hoàn tất

Fresh-context cùng-model reviewer `/root/r26_harness_independent_review`, `fork_turns=none`, nhận requirements và immutable hashes, không nhận verdict/rationale của tác giả. Agent dừng với **application network permission was revoked**, không có report. Worker inventory riêng `/root/r26_remaining_acceptance_inventory` dừng vì usage limit, cũng không có report. **UNAVAILABLE/NOT_COMPLETED**, không NO_MATERIAL_FINDINGS, không nghiệm thu độc lập. Không retry hoặc đổi model để tìm verdict. Coordinator tự kiểm source/tests và stability; đó không thay reviewer độc lập.

## Phần còn thiếu để đóng toàn Day

1. Fresh native provider packet: hiện lịch sử 6 PASS / 1 TEST_DEFECT / 8 NOT_RUN trên 15. R26 chỉ pending contract, chưa chạy provider; R24 closed envelope không được mở lại.
2. Năm photo bindings R23 vẫn staged do closure muộn; không promote. Tổng còn 20 canonical bindings, denominator 325 không đổi.
3. Full 59 state/field/effect/privacy acceptance, current private public-path bypass, early-security sign-off/delta checklist và whole-Day review còn mở. R25 đối chiếu 9 candidates/44 recipe-bound/6 unproven không phải acceptance.
4. Mandatory complexity còn FAIL 35 hàm/15 production files, max 62. Cần deviation production riêng với exact allowlist, working-content rollback và native/equivalence regressions; R26 local contract cấm sửa production.
5. Coverage metric/scope disposition còn OPEN; không tự chọn lines-only từ historical lines 83,45%/branches 69,13% để ký PASS. Dependency advisory online chưa refresh.
6. Scoped R26 independent review không hoàn tất vì runtime/quota; không dùng local test count để lấp phần này.

**Next execution boundary:** cần scoped review khả dụng trước provider; provider cần fresh exact authorization theo contract mới (45 cloud gồm 13 cleanup, 80 local API, 60 phút, tối đa 5 synthetic Auth/2 owned objects, project đã chỉ định). Không tái dùng approval gắn run R24 đã closed. Production complexity là scope khác; ghi deviation không tự tạo authority. Không cam kết chỉ provider PASS là full Day PASS. Không nghiên cứu lại driver/framework hoặc tạo thêm local tranche không có oracle mới.

## Bằng chứng

- [Local validator và native command exits](<D:/My Playground/PawMate/output-evidence/security/day137/d137-harness-readiness-20261006-r26/validation.json>)
- [Cleanup regression đỏ/xanh](<D:/My Playground/PawMate/output-evidence/security/day137/d137-cleanup-traversal-20261006-r26/summary.json>)
- [PID topology proof](<D:/My Playground/PawMate/output-evidence/security/day137/d137-harness-correction-20261006-r26/direct-verification.topology.json>)
- [R25 quality scope và exact production allowlist](<D:/My Playground/PawMate/output-evidence/security/day137/d137-quality-reconciliation-20261006-r25/reconciliation.md>)

Rule retrospective: không thêm permanent rule/memory. Các rule hiện hữu về first-failure, actual exit, process identity và bounded authority đã bao phủ; invariants được đặt vào deterministic tests. Không merge/push hoặc chuyển Day bằng partial result.
