# Day 134 — Auth, abuse and private-media security report

## Kết luận

**PASS** ngày 2026-09-28. Bốn oracle `D134-V01..V04` đều đạt trên source/build fingerprint đã khóa tại entry gate `D134-ENTRY-20260928`; required skip bằng 0. Acceptance và cleanup/provenance được kiểm tra độc lập và đều `PASS`.

Day 134 là TEST lane. Không có production source, API contract, router, feature flag, bucket policy hoặc Supabase project configuration nào bị sửa trong lane này. Chỉ harness, fixture tổng hợp do run sở hữu, tài liệu và evidence được tạo.

## Target và envelope đã khóa

- Target cloud: Supabase prelaunch `qeoowayxfqyhfcgnrfnv`, không có dữ liệu người dùng thật theo xác nhận của owner.
- Cloud write chỉ gồm 1 Auth user và 7 object tổng hợp do run sở hữu; tất cả đã xóa và readback bị từ chối.
- Local proof dùng PostgreSQL/Redis/API tạm; database, key, process và port đều đã dọn.
- HTTP: 27/300 request; concurrency tối đa 10.
- Supabase Auth: 1/2 user; Storage: 7/10 object; paid-provider call: 0; bucket/policy/config mutation: 0.
- Source post-run: 28/28 file khớp fingerprint entry, zero mismatch.

## Oracle results

| Oracle | Kết quả | Bằng chứng chính |
|---|---|---|
| D134-V01 | PASS | Hai API production-mode; weak production config bị từ chối; login/tamper/refresh/replay đúng mã lỗi; restart instance vẫn giữ session; quota N+1 nhận 10 và từ chối 1, không tạo session side effect; Redis key không lộ raw email. |
| D134-V02 | PASS | Hai client session; logout từ A làm refresh B trả `AUTH_009`, cả hai access token trả 401, active session còn 0; Flutter live-backend logout test thực sự chạy và PASS, không skip. |
| D134-V03 | PASS | Supabase Storage thật: anonymous và outsider direct GET/list đều bị từ chối; participant proxy trả đúng bytes; revoke có hiệu lực; reject không để DB/outbox side effect; old public/CDN path bị từ chối sau cửa sổ quan sát 57.427 giây. |
| D134-V04 | PASS | Validator chấp nhận fixture hợp lệ và từ chối sáu mutation: thiếu case, mock-only, stale hash, required skip, residual fixture, vượt request budget; cleanup cloud/local/environment có readback. |

## Fresh tests trên artifact cuối

- Auth/abuse HTTP matrix: 2 case, mọi check PASS, 27 request.
- Required DB integrations: 4 suite, 10/10 test PASS, zero required skip.
- Flutter live logout integration: 1/1 PASS, output `All tests passed!`, zero required skip.
- Live media matrix: `D132-V01..V04` tái thực thi mới trong run `d132-d134-20260928-r1`, 47 check PASS trên target Supabase thật.
- Fatal scan: không có unexpected `Unhandled request error`, startup failure, `FATAL EXCEPTION` hoặc ANR trong API acceptance logs. Lỗi startup ở negative control weak-config là kết quả mong đợi.

Full D133 regression không được chạy lại vì 28 source/build input được freeze và post-run revalidation khớp hoàn toàn. Day 134 vẫn chạy mới các integration từng conditional-skip trước đây; chúng không được suy diễn từ D133.

## First failures và corrections

1. Entry preflight ban đầu báo `SUPABASE_CONFIG_INCOMPLETE` vì chỉ nhận tên key legacy. Harness được sửa một lần để chấp nhận alias `SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_SECRET_KEY` hiện hành mà không lưu secret.
2. Local `r1` fail trước traffic do `Start-Process` tách path có khoảng trắng. Runner chuyển sang đối số tương đối từ working directory.
3. Local `r2` fail hai distance test vì disposable `prisma db push` không materialize generated PostGIS geography như migration deployed. Disposable-only parity SQL khôi phục đúng contract; `r3` GREEN 10/10.
4. Closure `r1` fail trong validator khi `Array.map(resolve)` truyền thêm callback arguments. Failure được giữ lại; correction bind đúng một path.
5. Closure `r2` bị exit preflight từ chối vì manifest còn hard-code run ID `r1`. `r3` lấy path và manifest ID từ cùng một constant; syntax, self-test, normal validation và run-ID readback đều PASS.

Không first-failure nào bị xóa hoặc đổi thành product defect. Không correction nào nới oracle.

## Cleanup, secret và provenance

- Local: 2 fixture user, 10 Redis key và 3 exact run-owned outbox row đã xóa; readback còn 0.
- Runtime: API A/B, PostgreSQL, Redis dừng; ports giải phóng; local database directory xóa.
- Cloud: 7 object và 1 Auth user tổng hợp đã xóa; readback denied.
- Secret scan: 141 text artifact, 0 match JWT/service-role/secret pattern.
- Evidence manifest: 144 file, mỗi file có byte count và SHA-256.

## Artifacts chuẩn

- Entry gate: `docs/management/gates/D134-ENTRY-20260928.json`.
- Local final run: `output-evidence/security/day134/d134-local-20260928-r3/`.
- Live media run: `output-evidence/security/day-132/d132-d134-20260928-r1/`.
- Acceptance: `output-evidence/security/day134/closure-20260928-r3/acceptance-validation.json`.
- Cleanup/provenance: `output-evidence/security/day134/closure-20260928-r3/cleanup-provenance-validation.json`.
- Manifest: `output-evidence/security/day134/closure-20260928-r3/evidence-manifest.json`.
- Preserved failures: `d134-local-20260928-r1`, `d134-local-20260928-r2`, `closure-20260928-r1` và `closure-20260928-r2`.

## Residual risk và phạm vi không claim

- Đây là prelaunch Supabase + production-mode local API proof, không phải deployment production có user thật.
- Không gọi provider trả phí và không chứng minh behavior của provider thật.
- CDN invalidation không tức thời; cửa sổ quan sát fresh run là 57.427 giây. Contract private proxy/no-store vẫn là biện pháp chính.
- LSP TypeScript và Biome không cài ở máy thực thi; không claim LSP/Biome. `node --check`, TypeScript CLI, PowerShell parser và repo tests tương ứng đã PASS.

## Quyết định

Day 134 đủ Definition of Done và được đóng `PASS`. Day 135 chỉ chuyển thành `ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED`; cần entry check mới xác minh gate/hash D134 và độ khớp route/role/field/state matrix trước khi thực thi.
