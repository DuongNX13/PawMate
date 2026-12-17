# PawMate — Security addendum đề xuất, Day 130–147

<!-- SECURITY-ADDENDUM-20260921:START -->
**Bản lưu lịch sử — không còn là kế hoạch hiện hành.** Yêu cầu chi tiết hóa và lưu roadmap ngày 21/09/2026 đã được triển khai thành [roadmap bảo mật v1.0](<D:/My Playground/PawMate/docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md>) và [addendum trong roadmap chính](<D:/My Playground/PawMate/docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md>). Trạng thái hiện tại là PLANNED_NOT_STARTED; chưa mở execution. Các nhận định “chưa thay roadmap/ledger” và estimate 18–25 ngày dưới đây phản ánh thời điểm đề xuất ban đầu; bản chi tiết mới có 90 task, 72 nhóm kiểm chứng và estimate 21–34 ngày công. Nội dung đề xuất cũ được giữ để truy vết.
<!-- SECURITY-ADDENDUM-20260921:END -->

Trạng thái: **PROPOSED — chưa phê duyệt thực thi; chưa thay roadmap/ledger/gate gốc**.

Nguồn: [review 21/09/2026](<D:/My Playground/PawMate/docs/security/PAWMATE_APP_SECURITY_REVIEW_20260921.md>), [inventory Day1–129](<D:/My Playground/PawMate/docs/security/PAWMATE_DAY_INVENTORY_20260921.md>). Baseline cuối đang ghi nhận D112 PASS; D113 NOT_STARTED.

## 1. Phạm vi, thứ tự và ngân sách

- Bổ sung **18 Day scope**: D130–147; không dùng lại D113–129 đang có hợp đồng bất biến.
- Đây là ID quản trị, **không có nghĩa làm bảo mật sau release D129**. Addendum khi được duyệt phải thêm security dependency trước D127–129.
- Thứ tự đề xuất: D112 → D130–137 (ưu tiên rủi ro hiện có) → D113–126 (roadmap chức năng/cross-platform cũ) → D138–147 (harden và test artifact tích hợp cuối) → D127 → D128 → D129. Mọi thay đổi source sau security proof phải chạy lại phần bị ảnh hưởng trước release.
- Sửa thứ tự dependency chỉ sau PO approval và ghi addendum; lượt review này không đổi các gate.
- Ước lượng hoạch định: 18 scope này khoảng **18–25 ngày công kỹ thuật**, thường 4–6 tuần lịch cho một người làm chính khi có staging/Mac/device; không phải cam kết 18 ngày tự động sẽ PASS. Giảm được khi reuse proof cùng source/contract; tăng nếu phải migration private media/account lifecycle trên dữ liệu thật.
- Không mở rộng sang payment/admin portal/MFA mọi user/E2EE chat nếu sản phẩm chưa có nhu cầu. Admin/operator cloud accounts vẫn phải có MFA/least privilege phù hợp.
- Staging test dùng fixture, giới hạn request/cost/time và cleanup. Không thử brute-force/load/DAST lên production hoặc gửi email hàng loạt.

## 2. Điều kiện chung cho mỗi Day

Entry: gate phụ thuộc PASS; scope/allowlist/owner và baseline HEAD + dirty-content hash được khóa. Không dùng chỉ HEAD để đại diện worktree bẩn.

Exit: yêu cầu của Day đủ proof; P0/P1 của phạm vi = 0; negative test thật đạt; regression đúng source/artifact; rollback/cleanup kiểm chứng. `SKIP`, `NOT_RUN`, `INCONCLUSIVE` không được đổi thành PASS. Nếu phát hiện lỗi ở TEST Day, ghi `<Day>-deviation` và sửa/retest trong cùng Day được duyệt; **không mở Day kế tiếp chỉ để bỏ qua blocker**. Lịch sử failure giữ nguyên.

Proof tối thiểu: control ID → feature/route/field/storage object → role → testcase → expected/actual → artifact hash → verdict. Gate chấp nhận và gate integrity/cleanup tách nhau. Fix bug có red trên pre-fix/controlled mutation và green trên bản sửa; exit code scanner không thay oracle hành vi.

## 3. Roadmap chi tiết

### Day 130 — Khóa security contract và mô hình rủi ro

- Owner: Tech lead + QA + PO. Entry: D112 và addendum được duyệt.
- Kiểm kê mọi route/method/service/worker/table/storage bucket/external integration và flags; phân biệt implemented, enabled, deployed, proven.
- Tài sản: credential/session, PII/account, hồ sơ thú cưng, GPS chính xác, chat/request/media, signing/CI secrets. Vẽ trust boundaries mobile → API → DB/Redis/Storage/providers.
- Khóa applicability ASVS 5.0/MASVS/API Top10, risk register SEC-01…09, role matrix anonymous/A/B/shelterA/shelterB/worker, test-data allowlist, deployment targets.
- Đối soát historical closure/skip; không chạy lại canary Day103 tổng quát hoặc gom mọi lịch sử thành security PASS.
- Output: security requirement matrix, active-surface inventory, threat model có assumptions, staging/test plan, risk/deviation register.
- PASS: không còn surface/owner nhạy cảm chưa xác định; môi trường test quyền hạn và cleanup rõ; PO chốt product privacy choices cần cho D140 hoặc đánh dấu deadline quyết định.

### Day 131 — Production config, secret và token contract

- Owner: Backend. Entry: D130 PASS.
- Cấm fallback in-memory/dev adapters trong production; yêu cầu DB/Redis/identity/storage config đúng tính năng enabled, startup fail-closed và readiness thật.
- Chặn dev/weak/trùng secret; phân tách môi trường/access-refresh, định nghĩa rotation/version/expiry và tránh lộ config trong lỗi/log.
- Khóa thuật toán JWT, issuer/audience/token type, TTL/skew; giữ refresh revocation và backward compatibility theo migration window được duyệt.
- Kiểm tra production không auto-verify email khi provider rate-limited; giữ guard đã có. OAuth chỉ triển khai/test sâu nếu enabled; nonce/state/audience/account-link phải có contract.
- Test: missing/invalid config, Redis/DB outage, swapped token type, expired/revoked/wrong issuer/audience, rolling rotation hai instance.
- PASS: cấu hình sai không mở app ở chế độ giả/không bền vững; valid deployment hoạt động; secret canary không xuất hiện trong output.

### Day 132 — Tách media private khỏi public

- Owner: Backend/Storage. Entry: D131 PASS. Ưu tiên SEC-01.
- Phân loại purpose và parent authorization: chat private; ảnh public cần chính sách/consent rõ. Không dùng URL khó đoán như quyền truy cập.
- Authenticated media read hoặc signed URL TTL ngắn cấp sau participant check; revoke membership/closed/deleted resource theo contract; phân biệt upload/download quyền.
- Lập migration cho derivative `adoption_chat` public hiện có, URL cũ/cache, pending tickets, orphan objects và rollback. Chỉ inventory/migrate dữ liệu live khi đã có quyền riêng.
- Không phá ảnh Pet/Rescue/Adoption public hoặc đồng nhất mọi bucket thành public/private.
- Test: user A upload → A/B participant đọc; outsider không đọc qua API, object URL, bucket listing; expire/revoke/replay; ownership swap/parent swap.
- PASS: private media không có public path hoạt động trong staging, URL cũ xử lý theo migration proof; fixture cleanup sạch.

### Day 133 — Session lifecycle và chống lạm dụng

- Owner: Backend + Mobile auth. Entry: D132 PASS.
- Fresh proof refresh rotation/reuse, logout/revoke across devices/processes, concurrent refresh, locked/removed user, interrupted refresh và session store outage.
- Quota nguyên tử theo action/account/IP ở register/verify/resend/login/review/report/upload/chat/request/map; trusted proxy và spoofed forwarded header không bypass.
- Giới hạn bytes/concurrency/request time/third-party spend; response 429/Retry-After, recoverable UX; chống account-lockout DoS.
- Đánh giá enumeration ở register/login/reset/verify; reset/change-password chỉ được thêm nếu contract có và PO duyệt.
- PASS: abuse fixtures bị chặn ở server, phiên hợp lệ vẫn hoạt động; scale hai API instances không nhân quota hoặc mất revocation.

### Day 134 — TEST: Auth, abuse và media-access

- Owner: QA security; Entry: D133 PASS. Không dùng client/provider setters làm proof phân quyền.
- Chạy black-box local/staging bằng account fixture: login/revoke/refresh race, token substitution, upload purpose/owner swap, outsider object GET, signed-link expiry.
- Kiểm tra production-mode config matrix và distributed quota qua hai API instances; giữ first failure và controlled red/green cho fixes.
- Chạy live-backend logout integration đang conditional; không tính skip hoặc suite cũ thành lượt chạy mới.
- PASS: toàn bộ control IDs D131–133 có expected/actual và independent DB/storage/session oracle; không fatal/privacy leak; test fixtures được xóa.

### Day 135 — Phân quyền và validation toàn bộ API

- Owner: Backend. Entry: D134 PASS.
- Matrix mỗi method/route: auth, role, owner, resource state, returned fields, body/query/path allowlist và rate budget.
- Pet/health/reminder/notification/preferences; Rescue draft/publish/comment/status; adoption decisions/requests/MyRequests/chat/read/media; Vet review/report/helpful vote.
- Thử BOLA/IDOR đổi IDs, mass assignment owner/status/verified fields, path/query abuse, field overexposure, privilege/function bypass, race/idempotency cross-user.
- Flag-off bảo vệ backend chứ không chỉ route Flutter; pagination/cursor, SQL raw/RPC input và error paths có bound.
- Xác định URL consumers/external intents; không gọi SSRF khi code chỉ hiển thị ảnh, nhưng mọi server-side fetch phải có allowlist/redirect/private-IP/time/size policy.
- PASS: mọi route nằm trong allow/deny matrix và negative tests; không tự thêm quyền admin/shelter chỉ vì client gửi role.

### Day 136 — Database, RLS, Storage và least privilege

- Owner: Backend/DB/DevOps. Entry: D135 PASS.
- Inventory grants/RLS của tất cả tables/views/functions/sequences và storage; tách runtime role khỏi migration/admin; xét SECURITY DEFINER/search_path, exposed schemas/RPC/realtime nếu bật.
- Giữ private exact location; đối soát outbox/idempotency/session/reminder worker không mở read/write cho anonymous/authenticated ngoài policy.
- Snapshot và rollback SQL trước thay đổi; dùng migration có kiểm thử, không sửa cloud ngẫu hứng từ dashboard.
- Làm fresh DB integration với đúng engine/Postgres extensions; Redis TTL/index/cluster design chỉ thay khi deployment cần.
- PASS: direct access A/B/anon đều đúng, runtime không quyền quản trị, service-role không được dùng để giả proof RLS; migration forward/rollback đạt trên staging.

### Day 137 — TEST: Cross-role API + persistence

- Owner: QA. Entry: D136 PASS.
- Chạy full endpoint negative matrix với hai adopter/hai shelter và owner/outsider; đọc trạng thái DB trước/sau request bị từ chối.
- Chạy bốn suite DB conditional hiện hữu và mọi security suite mới, không skip. Đối chiếu HTTP/API response với SQL và Storage, kể cả rejected write không tạo outbox/notification.
- Concurrent publish/status/request/chat/read/refresh; retry key của user khác; deleted/closed resource và deny sau quyền bị thu hồi.
- PASS: không cross-account read/write/side effect hoặc field leak; mọi applicable control có test thật. Sau gate này có thể tiếp tục roadmap D113–126 trước khối kế tiếp.

### Day 138 — Media pipeline an toàn dùng chung

- Owner: Backend + Mobile media. Entry: D137 PASS và baseline tích hợp D126 (theo thứ tự đề xuất).
- Đưa Vet review photo về chính sách chung với Rescue/Pet/Adoption; kiểm tra bytes thực, decode, dimensions/pixel count, payload/processing budgets, MIME mismatch, metadata và safe filename.
- Test malformed/truncated JPEG/PNG/WebP/MP4, metadata GPS, extension mismatch, oversized fields/arrays; không dùng malware thật hoặc parser tự viết mới thiếu lý do.
- URL allowlist đúng producer, storage content headers, private/public cache policy, duplicate completion và orphan cleanup.
- PASS: toàn bộ uploader/consumer được map về policy; bytes đọc ra được kiểm tra metadata, không chỉ kiểm tra cờ `metadataRemoved=true`; ảnh hợp lệ không regression.

### Day 139 — Bảo vệ dữ liệu trên điện thoại

- Owner: Flutter/platform. Entry: D138 PASS.
- Audit secure storage/session + SharedPreferences/adoption drafts + temp media/cache/log/clipboard theo sensitivity, account scope và TTL.
- Minimize payload; mã hóa dữ liệu nhạy cảm bằng thư viện chuẩn nếu cần giữ lâu, key quản lý bằng Keystore/Keychain; không tự tạo cipher.
- Purge owner-scoped drafts/private media khi logout/delete/account switch theo contract; race save/logout, process death, storage denied và restore không hồi sinh session cũ.
- Android backup/data extraction và iOS protection/backup policy theo file; kiểm thử artifact release merged configuration.
- PASS: xác minh bằng dữ liệu fixture trên disk/backup/restore; token/private draft không xuất hiện ở khu vực plaintext/backup không được phép; offline UX vẫn hoạt động.

### Day 140 — Privacy lifecycle, consent và retention

- Owner: PO + Backend/Mobile. Entry: D139 PASS và chính sách dữ liệu được PO duyệt.
- Chốt giữ/xóa exact GPS, chat/request, review media, temp uploads, logs/backups; chứng minh public DTO/events/notifications không lộ exact coordinate hoặc PII ngoài scope.
- Định nghĩa rồi triển khai account deletion/export/cancel window nếu được đưa vào sản phẩm; xác thực lại trước action nhạy cảm, revoke sessions, idempotency, worker retry, shared-resource treatment.
- Nếu account deletion tiếp tục ngoài v1: có lý do/policy rõ và đánh giá điều kiện phát hành; không gắn nhãn privacy-complete tùy tiện.
- Report/abuse cần owner vận hành, giới hạn spam, block/report permissions theo product; không tự xây admin portal mới.
- PASS: deletion/retention fixtures được kiểm tra ở DB, storage, cache, outbox và backup policy; consent/version/copy khớp thực thi. Không claim legal compliance từ kỹ thuật.

### Day 141 — TEST: Mobile storage, upload và privacy

- Owner: QA mobile/security. Entry: D140 PASS.
- Thiết bị Android và iOS: account A→logout→B; restart/offline/backup restore; secure storage failure; stale draft; recent-app preview/notifications/clipboard theo risk đã chốt.
- Upload cùng bộ fixture qua mọi feature, download kết quả để kiểm tra MIME/metadata/cache/private reads; field-response/log privacy trên server.
- Delete/retention jobs replay, failed partial deletion recovery, private media link sau revoke.
- PASS: không skip iOS rồi claim cross-platform; evidence UI + network + filesystem/DB oracle phù hợp, không chứa dữ liệu người thật.

### Day 142 — Security CI và supply-chain

- Owner: DevOps + Backend/Flutter. Entry: D141 PASS.
- Bắt buộc SAST hỗ trợ TS/Dart và manual coverage cho phần tool không hỗ trợ; secret scan source/history/artifact an toàn; dependency audit cả backend/mobile/native/container.
- Pin toolchain/actions thích hợp, least-privilege workflow token, untrusted PR không có secrets/signing key, protected checks; bỏ scaffold success cho required security jobs.
- SBOM/provenance theo đúng artifact, signing secret handling và dependency update SLA; low dev advisory có owner/expiry không bỏ qua vô thời hạn.
- PASS: positive fixture sạch đạt, fixtures secret/high-risk/omitted-security-job bị fail; build production không lẫn test app/dev secret; không chỉ chạy scanner một lần trên máy cá nhân.

### Day 143 — Runtime, logging, TLS và bảo vệ vận hành

- Owner: DevOps. Entry: D142 PASS; staging/infra scope được cấp quyền.
- Backend image least privilege, non-root/read-only phù hợp, production-only dependencies, deterministic entrypoint; private DB/Redis access/TLS/configuration theo deployment.
- Proxy/HTTPS/security headers/CORS chỉ theo consumer thực tế; CORS không thay authorization, CSRF chỉ applicable nếu browser credential model tạo rủi ro.
- Quota/timeout/cost alert ở edge + API; collector audit event có actor/action/resource/result/correlation nhưng không lưu token/chat body/exact GPS.
- Redaction canary, access/retention cho logs, health/readiness ít dữ liệu, worker idempotency/quiet-hours và secrets least privilege; rollback/runbook.
- PASS: proof deployment settings + request/denial/log oracle thật; staging outage được phục hồi, không giả rằng repo config đã được deploy.

### Day 144 — Android/iOS release hardening

- Owner: Flutter/platform. Entry: D143 PASS và iOS toolchain/device sẵn sàng.
- Release từ chối HTTP/local/test endpoint, diagnostic proxy override, insecure TLS adapter; QA launcher ngoài production. Xác minh signed APK/AAB/IPA chứ không chỉ source.
- Android exported components, intent/link validation, backup flags, permission minimization, WebView nếu có; iOS ATS/entitlements/keychain/accessibility/protection/link handling.
- Safe tel/map/share intent không cho untrusted URL gây hành động ngoài ý muốn; stale auth-return path không vượt authorization.
- Root/jailbreak/app attestation/pinning chỉ theo rủi ro đã chốt và có graceful behavior/rotation, không dùng làm ranh giới phân quyền duy nhất hoặc phá accessibility.
- PASS: dynamic tests trên release với TLS/proxy/backup/link fixtures, đúng platform; không sử dụng Android emulator để ký PASS cho iOS.

### Day 145 — TEST: Security integration / pentest staging

- Owner: QA/security reviewer khác người implement nếu nguồn lực cho phép. Entry: D144 PASS.
- Kiểm thử black-box/gray-box có scope/rate cap: account takeover paths, BOLA, privilege escalation, sensitive-flow abuse, upload/media exposure, malformed input, flags/direct links, resource exhaustion ở mức an toàn.
- DAST API có session/role setup đúng; review alert/log/DB side effects. CSRF/XSS/SSRF/realtime chỉ chạy nơi actual surface tương ứng tồn tại.
- Re-run negative controls qua mobile và direct API/Storage để UI không che lỗi server. Không coi scanner zero issue là full PASS.
- PASS: zero critical/high trong scope; medium có fix hoặc PO/security risk acceptance có hạn; security applicability matrix không thiếu case. Defect mới được sửa/retest trong deviation Day145 trước khi mở Day146.

### Day 146 — TEST: Rotation, backup restore và incident drill

- Owner: DevOps + QA. Entry: D145 PASS.
- Diễn tập lộ test key, revoke/rotate JWT/service/worker secrets trong staging; session invalidation và rollback an toàn, không tự xoay secret production.
- Restore DB + private storage + key dependencies vào môi trường cô lập; xác minh quyền/retention không mất sau restore, migrations không hồi sinh dữ liệu đã bị xóa trái policy.
- Diễn tập spam upload/chat, leaked private-media URL và provider outage; alert thật đến đúng test channel, containment có owner/thời hạn.
- PASS: thời gian phát hiện/khôi phục theo mục tiêu D130 đã duyệt, artifact và cleanup thật; không lấy backup job success làm restore proof.

### Day 147 — Security full regression và sign-off

- Owner: Tech lead + QA + PO. Entry: D146 PASS.
- Freeze final source/build inputs/deployed versions, chạy lại applicable security matrix + mandatory full tests/build/lint/coverage/dependency/secret scans.
- Chứng minh security fixes không phá 32 canonical, detail/state flows, five-anchor nav, permission/accessibility. Reuse Day103 chỉ nếu source/control không đổi; không lặp cả harness để tăng số test.
- Manifest đầy đủ route/control/case/platform/build hash/evidence/reviewer; tách integrity và behavioral acceptance; privacy scan/cleanup.
- PASS: toàn bộ controls applicable có proof final-build, no unresolved P0/P1/security high, approved residual risks rõ, security gate được ký. Đây là prerequisite mới cho D127, không thay D127 performance/data-integrity test hoặc D129 release.

## 4. Ma trận coverage tối thiểu để không bỏ sót chức năng

| Surface | Implementation | Dedicated verification |
|---|---|---|
| Auth/register/verify/refresh/logout | D131, D133 | D134, D145, D146 |
| Pet/Home/Profile, Health/Reminder/Notification | D135, D139, D140 | D137, D141 |
| Vet discovery/review/upload/report | D133, D135, D138 | D137, D141, D145 |
| Rescue map/location/draft/publish/comments/status/flags | D135, D136, D138, D140 | D137, D141, D145 |
| Adoption listing/filter/request/MyRequests | D133, D135, D139 | D137, D141 |
| Chat/message/read/media/participant | D132, D133, D135, D139 | D134, D137, D141, D145 |
| DB/RLS/Redis/Storage/workers | D131, D136, D143 | D137, D145, D146 |
| Device storage/network/intents/release | D139, D144 | D141, D145, D147 |
| CI/artifacts/logging/infra/incident | D142, D143 | D146, D147 |

## 5. Chống kéo dài harness và scope

- Dùng framework/driver hiện có đạt mục đích; không viết hệ thống collector mới khi HTTP/SQL/file oracle đủ chứng minh security requirement.
- Phân biệt fixture/positive control/negative control và production proof. Không nhân một journey thành nhiều PASS khi thiếu oracle riêng.
- Mỗi failure class harness có một correction dựa trên evidence; lỗi lặp lại thì giữ BLOCKED, bàn giao reproduction ngắn, không quay lại nghiên cứu tool từ đầu.
- Không đặt lại deadline để giấu hết budget; số security case khóa từ inventory trước execution, không chốt tùy ý một denominator đẹp.
- Không nâng Day sang PASS nhờ tăng timeout, xóa test, bỏ platform hoặc nới oracle. Rủi ro mới dùng risk/deviation record, không rewrite gate cũ.

## 6. Điều kiện quyết định trước khi bắt đầu

1. PO duyệt addendum, thứ tự execution mới và phân công owner; không tự mở Day130 từ tài liệu này.
2. Xác nhận có user/dữ liệu thật không để chọn containment/migration thích hợp cho SEC-01; hạn chế phát tán media private trước khi xác minh.
3. Staging disposable DB/Redis/Storage và account fixture, quota/cost envelope; quyền đọc production config riêng nếu cần, không in secret.
4. Mac/iOS/device readiness và policy retention/deletion. Nếu thiếu, khai báo blocker đúng lane trước khi nhận cam kết timeline.

Không có thay đổi chức năng, cloud, secrets, gates hoặc scope cũ được thực hiện trong lượt lập roadmap này.
