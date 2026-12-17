# Day137 R29 — Shared guard và private producer đã có proof local

Ngày 08/10/2026. **Day137 vẫn BLOCKED / IN_PROGRESS; chưa mở Day tiếp theo.** Đây là tiến độ thực thi [kế hoạch đã duyệt](<D:/My Playground/PawMate/docs/qa/security/day137/DAY137_CLOSURE_PLAN_20261007.md>), không phải sign-off hoặc quyền chạy cloud mới.

## Kết quả mới, đã kiểm chứng

| Hạng mục | Bằng chứng | Giới hạn |
|---|---|---|
| Guard chung + signed-upload boundary | 43/43 kiểm thử; exit0, 0 fail/skip | Synthetic controls và child process local, không phải provider traffic |
| Private producer | 12/12 kiểm thử, lint/complexity và strict noEmit exit0 | Không sửa source production hoặc lockfile |
| API/SQL/Redis integration cuối | `private-combined-local-3`: 13/13 ca, 21 API, 30 installed-SDK dispatch | PostgreSQL/PostGIS/Redis và production handlers thật; Storage synthetic, 0 cloud/0 external |
| Packet validation | 13 oracle replay khớp; positive1 + negative19 bị từ chối đúng | Không promote canonical/state từ packet local |
| Fresh-owned cleanup | SQL0, Redis0, object synthetic0, writer0, hai port trống, data mới đã xóa | Không đóng residual cleanup của notifications2 cũ |
| Source/history preservation | 654 source7 refs + 179 R28 refs được rehash, không drift | Helper mới được pin riêng, không gán cho source7 |

Source7 giữ `273f4eb1968dac2d95f7140717d2b7c957fa096cd605a275b619beca64db9299`. Harness private6file fingerprint `f6325e1b8c8b02494195a826b1f335d381e9521b3dc9402935623ad7e2a55dd5`; entry SHA `99b9aeffe36707512015a97d5431abc987406d9b724a4c10b01e5dd997ef0f2b`. Không đổi backend/router/schema/flags/lockfile trong slice này.

## Những thay đổi thực tế

1. **Single parent guard:** journal append-only, exclusive lock và fsync trước dispatch; cùng clock/cap giữa các process. Failure latch chặn request thường/lane tiếp theo; chỉ giữ cleanup reserve của lane hiện tại. Không reset clock hoặc tái mở envelope cũ. Native activation kiểm exact approval, source/harness và independent review trước credential/runtime.
2. **Signed upload:** token chỉ được đăng ký từ phản hồi thành công cho exact-owned key; giữ memory-only, chặn đổi key/origin, replay, redirect, upsert hoặc đường public không được phép. Native-capable transport được thử qua installed SDK với synthetic dispatch, chưa chạy Supabase.
3. **Private producer:** cùng chuỗi13 predicate dùng production ticket/complete/chat/read handlers. Independent psql/redis-cli/SDK readback cho staging, verified, năm role-read, wrong-thread/nonmember/revoked/expired/public bypass/cleaned. 21 API claim đi qua parent guard; safe capture loại access/refresh/signed tokens. PID, start time, executable và command line của runtime phải khớp lease sống.
4. **Evidence và cleanup:** lưu first failure; kiểm positive và lỗi thiếu/trùng case, sai identity/fingerprint, cloud relabel, pending request và cleanup không sạch. Fresh-owned database mới chỉ xóa sau ownership/path/port checks, không chạm dữ liệu cũ bị tool-policy từ chối.

## Counterfactual và lỗi harness đã xử lý

- Token-key/shared-cap regressions: controlled RED exit1, current43-test GREEN exit0. Secret response capture: RED exit1 đúng test target → current12-test GREEN exit0. Không tính negative fixture là ca sản phẩm PASS.
- `private-combined-local-2` thất bại trước API vì TSX/CJS không nạp helper ESM có top-level await. Sửa riêng chỗ đọc process identity: gọi helper qua native Node ESM, bounded timeout. Lượt3 exit0 `07:54:11.803Z–07:54:47.855Z`; không giả định lỗi loader là lỗi GPS/storage/product. Lượt1 và2 giữ nguyên, cleanup riêng đều có artifact.
- `seal-run-1` phát hiện PowerShell serialize port collection rỗng thành `[null]`; sửa expression thu từng port, không bỏ qua unknown listener. `seal-run-2` exit0; packet `seal-1` khóa758ref bằng second hash. Lỗi đầu được giữ.
- **Coverage phụ trong `seal-1` không hợp lệ và đã được thay thế về metric**, không sửa file lịch sử: all-whitespace generated placeholder bị `v8-to-istanbul` trim, làm mất TSX offsets và báo zero runtime functions dù API đã chạy. Raw V8 giữ nguyên. Helper additive `coverage-local.mjs` dùng placeholder giữ offsets; counterfactual cũ RED `KNOWN_EXECUTED_RUNTIME_FUNCTIONS_MISSING` → GREEN exit0, thấy33 runtime functions chạy. Metric đúng của6helper: lines/statements98.06%, functions89.68%, branches89.83%. Đây là supplementary local coverage, không thay coverage69production source hoặc chứng minh native branch đã chạy.

LSP server thiếu `typescript-language-server`; apply_patch vẫn ghi file thành công. Không cài toolchain. Strict TypeScript compiler và ESLint được chạy trực tiếp, giữ raw exit/artifact.

## Kết quả trước tiếp tục tái sử dụng

300/325canonical và50/59state vẫn pending scoped/final review; không tăng denominator từ local13case. Backend598PASS/62suite/0fail/skip, coverage69source89.78/89.58/95.08/80.08; mandatory harness254PASS và quality independent15-file NO MATERIAL FINDINGS giữ nguyên theo [R28](<D:/My Playground/PawMate/docs/qa/security/day137/DAY137_CONTINUATION_20261008_R28.md>). Không gọi đó là lượt backend mới. Audit20Moderate dev,0High/Critical vẫn là residual dependency risk, không có dependency update.

## Exact remainder và bước tiếp theo

- **25canonical:** C011/C053/C054/C060 ×5role =20; năm PRIVATE_READ native.
- **9state:** tám PRIVATE_MEDIA (`staging`, `verified`, `wrong_thread`, `nonmember`, `expired`, `revoked`, `direct_public_bypass`, `cleaned`) và AUTH `provider_verified`.
- **Provider/photo parent integration chưa xong.** `day137-twenty-campaign.mjs` vẫn enforce parent55cloud/120API và contract `d137-complete20-r27`; runners R26/R27 tự mở lane budget riêng. Không thể chỉ thay số55 thành91. Provider producer còn tạo emails/user/object IDs trong child; phải bind fixture inventory với parent trước dispatch và ánh xạ remote Auth IDs sau response, không suy diễn planned ID là provider-issued ID. Giữ source7/old runner nguyên; adapter/entry mới phải pin riêng và được kiểm local.
- **Native activation chưa có exact fresh authority/review.** Candidate91cloud =65ordinary+26cleanup,160API,5Auth,9objects,0model,120min là PREPARED_NOT_AUTHORITY. Clock mới chỉ chạy trong synthetic proof; chưa initialize native campaign. Old closed envelopes không tái sử dụng. Native private-entry chưa chạy, chưa có final combined orchestrator/closer/binding packet.
- **Scoped review chưa hoàn tất:** `/root/day137_native_binding_review` không có final report do capacity; không retry/model-switch hoặc tự ký thay reviewer. Quality review15file cũ không thay review này.
- **Notifications2 cleanup:** fresh readback còn old PostgreSQL data tại run `d137-local-notifications-20261008-final-2`; deletion trước bị tool-policy từ chối. Không bypass; fresh-run cleanupPASS không phải whole cleanupPASS.
- Final delta checklist/sign-off chỉ đóng sau native25canonical+9state, review và cleanup đều đạt. Roadmap vẫn D137→D113–126→D138–147; D138 cần D126PASS, không nhảy Day.

## Artifact hiện hành

- [43 guard/transport tests](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/controls-current-3.command.json>), [12 producer tests](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/producer-unit-coverage-1.command.json>), [typecheck cuối](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/producer-types-4.command.json>), [lint cuối](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/producer-lint-4.command.json>).
- [Local run3 result](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/private-combined-local-3/result.json>), [producer validation](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/private-combined-local-3/producer-validation.json>), [cleanup](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/private-combined-local-3/cleanup-validation.json>).
- [Local freeze758refs](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/seal-1/manifest.json>), [provenance — coverage field superseded](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/seal-1/provenance-validation.json>), [coverage đúng additive](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/coverage-correction-1/coverage.json>).

Secret/PII pattern scan39JSON allowlist không có finding; đây không phải chứng nhận toàn worktree hoặc quyền upload raw evidence. Không cloud/model call mới. Rule retrospective: evidence-before-PASS, regression counterfactual và scope/cleanup rules hiện có đã bao phủ; không thêm permanent rule hoặc memory note.
