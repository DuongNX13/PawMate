# Day137 R30 — Provider/photo đã chạy qua parent guard ở tầng SDK

Ngày 08/10/2026. **Day137 vẫn BLOCKED / IN_PROGRESS; chưa chuyển Day.** Đây là tiến độ local của kế hoạch đã duyệt, không phải native acceptance, independent review hoặc quyền chạy cloud.

## Kết quả mới

| Hạng mục | Bằng chứng hiện hành | Giới hạn |
|---|---|---|
| Boundary/transport | 25/25 tests, exit0, fail0/skip0 | Installed SDK, dispatch tổng hợp; không gọi Supabase |
| Production-helper smoke4 | 55 SDK: provider45 + photo10, exit0 | Helper production thật; **0 Fastify API/DB baseline** |
| Parent envelope | 55 claim/settle, 40 ordinary +15 cleanup, pending0 | Một clock chung; private lane NOT_RUN |
| Owned cleanup | 5 Auth và 6 object attempts; readback Auth0/object0 | Synthetic state; không đóng cleanup cloud hoặc notifications2 |
| Packet controls | positive1, negative22 bị từ chối đúng | Không promote canonical/state từ local |
| Freeze/provenance | 258 refs stable second hash; writer0 | Native acceptance vẫn BLOCKED |

Smoke cuối: `production-smoke-final`, exit0, `09:26:14.720Z–09:26:25.171Z`. Source7 giữ `273f4eb1968dac2d95f7140717d2b7c957fa096cd605a275b619beca64db9299`; helper harness `6ffe578d5146822ce2b1c57745279cca26299e2d9a7a93c090a0de724919d03a`. Native parent clock chưa initialize.

## Đã sửa gì

1. **Provider/photo dùng parent guard thật**, không tái mở budgets R26/R27. Transport kiểm source, plan, self-identity và exact fixture inventory trước journal/dispatch; claim và fsync trước network operation; failure latch giữ cleanup reserve.
2. **Auth ID chỉ bind từ phản hồi thành công**, đúng email/run metadata và chưa xác nhận. ID dự kiến không được dùng để delete/get provider. Token giữ memory-only; malformed token vẫn giữ ownership ID đã chứng minh để cleanup, không giả định resource chưa được tạo.
3. **Ảnh review giữ naming production** `Date.now/randomUUID`. Bốn inventory entries là `PLANNED_DYNAMIC_KEY`, khóa Vet/user/run filename và byte hash. Actual key được append/fsync trước dispatch; chặn upsert, key khác, path alias và truy cập object không sở hữu. Convention này còn cần exact native approval/review, không phải key vật lý đã biết trước.
4. **Cleanup journal không còn stale**: frozen R26 traversal đọc Array.isArray/some/length từ read-only live view, không phải snapshot32call. Cleanup cuối ghi45 đúng với parent journal. Production public derivative sử dụng `x-upsert:true` theo contract có sẵn nhưng chỉ được dispatch một lần tới exact unique-owned key; không thay production để ép một flag khác.
5. Bốn helper production `EmailVerificationGateway`, `RescueMediaStorage`, `sanitizeRescueMedia`, `uploadReviewPhoto` chạy trên installed SDK. R26/R27 cleanup traversal được reuse, không sửa helper lịch sử. Global fetch ngoài transport bị chặn; external attempts0.

## RED/GREEN và first failure

- Unreturned Auth ID: controlled RED exit1 `Missing expected exception` → current25tests GREEN exit0.
- Stale cleanup journal: controlled RED exit1 `LIVE_CLEANUP_JOURNAL_COUNT: 32 !== 45` → current25tests GREEN exit0; smoke4 cleanup readback45.
- Smoke1 TEST_DEFECT: synthetic bucket metadata thiếu `video/mp4`, dừng tại23SDK trước upload. Một correction khớp production allowed MIME list; smoke2/3 được giữ làm lịch sử. Smoke3 trước sửa live-journal có metadata cleanup32, không dùng làm final proof.
- Strict typecheck đầu exit2 do interface inference và declaration cleanup guard cũ; correction chỉ ở adapter QA/narrow declaration cast, không sửa production. Current typecheck exit0. LSP server chưa cài; file apply_patch đã ghi, compiler được chạy trực tiếp, không nâng toolchain.

## Quality và preservation

- Current core25-test coverage: lines99.12%, branches95.60%, functions98.46%; lint/complexity và strict noEmit exit0.
- Supplementary merged5helpers: lines/statements100%, functions95.52%, branches96.01%; source-map offsets và recorded TS source hash được kiểm. Riêng smoke failure callbacks chưa chạy trên current source, per-file function77.77%. Không dùng số tổng để claim mọi nhánh lỗi đã được chạy hoặc thay production coverage policy.
- Rehash source7 **654**, R28 history **179**, private local seal **758**, R29 publication **31** refs: không drift. Không sửa backend/router/schema/flags/lockfile, roadmap frozen hoặc các packet lịch sử.
- Secret pattern scan66 allowlist JSON/JSONL/log files:0 findings; đây không phải toàn-worktree PII certification hoặc quyền upload raw evidence. Writers0 trước freeze; local fixture này không khởi động DB/service.
- Backend598PASS/62suite và harness254PASS, production69-file coverage89.78/89.58/95.08/80.08, audit20Moderate dev/0High/Critical là **bằng chứng R28 tái sử dụng**, không gọi đó là rerun. Private13case/21API/30SDK giữ proof local R29 riêng.

## Exact remainder — không tăng số nghiệm thu

- **300/325 canonical**,25 chưa nghiệm thu: C011/C053/C054/C060×5role=20, cùng5 `PRIVATE_READ` native.
- **50/59 state**,9 chưa nghiệm thu: PRIVATE_MEDIA `staging`, `verified`, `wrong_thread`, `nonmember`, `expired`, `revoked`, `direct_public_bypass`, `cleaned`; AUTH `provider_verified`.
- **Transport + helper smoke đã có proof**, nhưng **provider/photo Fastify/SQL/Redis producer under parent chưa hoàn tất**, final combined orchestrator/closer/bindings chưa có. Không gộp helper smoke thành15/5 product baseline hoặc gộp private run khác clock vào combined final acceptance.
- Exact combined authority/review chưa hoàn tất. Candidate91cloud=65ordinary+26cleanup/160API/5Auth/9objects/0model/120min vẫn PREPARED_NOT_AUTHORITY. Scoped reviewer `/root/day137_native_binding_review` chưa có final report/capacity; không dispatch retry, model switch hoặc coordinator tự ký.
- Old notifications2 PostgreSQL data còn tồn tại sau tool-policy rejected delete; không thử lại bằng shell khác hoặc claim wholecleanupPASS.
- Final native25canonical+9state, cleanup, independent review, final delta/sign-off còn thiếu. Roadmap giữ **D137PASS → D113–126 → D138–147 → D127–129**; D138 còn cần D126PASS.

## Bước triển khai tiếp theo

Đưa fixture plan/transport vừa khóa vào provider/photo **API producer thật**: production Fastify handler, owned PostgreSQL/Redis, 20 canonical oracles và independent response/effect readback. Thay cách runner cũ tạo random fixture/clock trong child bằng planned slots/shared claims; pin additive entry/factory riêng, giữ source7 và runner cũ nguyên. Dry-run local với synthetic provider trước khi final native review/authority; không gọi cloud để khám phá harness lỗi.

## Artifact

- [25 controls cuối](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-run-1/coverage-final.command.json>), [RED journal32/45](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-run-1/cleanup-count-red.command.json>), [RED Auth ID](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-run-1/auth-red.command.json>).
- [Smoke4 result](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/provider-photo-smoke-4/result.json>), [provider cleanup45](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/provider-photo-smoke-4/provider-cleanup.json>), [photo cleanup](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/provider-photo-smoke-4/photo-cleanup.json>).
- [258-ref freeze](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-seal-1/manifest.json>), [provenance local](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-seal-1/provenance-validation.json>), [acceptance BLOCKED](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-seal-1/acceptance-validation.json>), [coverage5helpers](<D:/My Playground/PawMate/output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-seal-1/helper-coverage.json>).

Rule retrospective: journal counterfactual, exact scope/source proof và cleanup-before-PASS đã thuộc rules hiện có; không thêm permanent rule hoặc memory note.
