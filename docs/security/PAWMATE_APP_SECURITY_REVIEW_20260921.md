# PawMate — Rà soát chức năng, lịch sử Day và khoảng trống bảo mật

Ngày: 21/09/2026. Trạng thái: **REVIEW COMPLETE / SECURITY ROADMAP PROPOSED**. Không phải security sign-off hoặc pentest production.

## 1. Kết luận

PawMate đã có nền tảng bảo mật thực sự: xác minh token và session phía server, bcrypt, refresh/session revocation, kiểm tra owner/participant, giới hạn một số payload và pagination, idempotency, tách vị trí Rescue riêng tư/công khai, lọc metadata media Rescue, secure storage cho session và ký Android release. Không nên viết lại toàn bộ những phần này.

Tuy nhiên, **các Day đã PASS không đủ để kết luận toàn App hiện an toàn khi public**. Có khoảng trống cụ thể ở đường đi media, bảo vệ dữ liệu trên thiết bị, fail-closed production, giới hạn chống lạm dụng và security gate liên tục. Đề xuất thêm **18 scope Day 130–147**, có 6 Day tập trung kiểm chứng/nghiệm thu, thực hiện trước release. Xem [roadmap chi tiết](<D:/My Playground/PawMate/docs/management/PAWMATE_SECURITY_ROADMAP_D130_D147_PROPOSED_20260921.md>).

## 2. Đã kiểm tra gì, chưa kiểm tra gì

- Đối chiếu đủ **112 Day ID đã có lịch sử thực hiện**, theo roadmap, các row/closure ledger và gate hiện có. Phụ lục gồm cả 17 Day 113–129 còn trong kế hoạch: [inventory từng Day](<D:/My Playground/PawMate/docs/security/PAWMATE_DAY_INVENTORY_20260921.md>).
- Đọc code hiện tại ở Flutter router/session/local storage/network/manifest, Fastify auth/API/service, Prisma/schema/SQL hardening, media/storage, workflows và Dockerfile; đọc hồ sơ các gate security/privacy/release quan trọng.
- Kiểm tra lại hash và byte count **7 artifact được gate D112 ký + dependency D111: 8/8 khớp**. Đây chỉ là integrity, không phải chạy lại 16 nhóm test hoặc penetration test: [kết quả integrity](<D:/My Playground/PawMate/output-evidence/security-review/20260921/source-integrity.json>).
- Không chạy lại toàn bộ test lịch sử, không quét tấn công endpoint live, không đăng nhập cloud, không đọc giá trị secret, không sửa production, roadmap gốc, ledger hoặc gate đã đóng.
- Trạng thái triển khai thật của API, database grants/RLS, bucket, reverse proxy/WAF, người dùng thật và iOS release **chưa được xác minh trong lượt này**. Kết luận source không được trình bày thành bằng chứng rò rỉ dữ liệu thực tế.
- Security skill được dùng để phân loại kiểm soát/điểm thiếu và ưu tiên rủi ro; không áp dụng checklist web một cách máy móc cho Flutter native.

## 3. Hiện trạng các Day

| Giai đoạn | Phần đã làm | Ý nghĩa đối với bảo mật |
|---|---|---|
| D1–12 | Audit, source/API/state/permission contract, design foundation | Có traceability; chưa phải threat model toàn hệ thống |
| D13–16 | Đăng nhập, đăng ký, xác minh email/OTP, session/logout | Có auth regression và Redis concurrency proof; cần đối chiếu artifact hiện tại |
| D17–21 | Pet list/create/edit/detail, Home/Profile | Dữ liệu riêng tư theo owner; cần kiểm thử IDOR xuyên tất cả API |
| D22–26 | Vet map/list/detail/review/photo/report/helpful vote | Có input/auth/duplicate flow; đường upload review khác luồng media mới |
| D27–33 | Health, reminder, notification, Phase 1 sign-off | Có ownership/validation/function tests; thêm kiểm tra dữ liệu nhạy cảm và worker |
| D34–49 | Rescue DB/API/UI, private location, media, comment/status/discussion | Có RLS patches, owner gate, media integrity; không nên làm lại GPS/TalkBack như kiểm thử security |
| D50–58 | Adoption listing/filter/decision/request/chat | Có participant-only API và persistence proof; quyền đọc media cần kiểm tra riêng |
| D59–64 | Preferences/privacy, health support, Phase 2 sign-off | Có privacy propagation và fix bypass media-review D63; chưa đủ retention/deletion lifecycle |
| D65–78 | Test design, Android integration/regression, nonfunctional, internal RC | D75 chỉ là security sanity/module tests + log/audit; D78 là internal Android RC, không phải public release |
| D79–99 | Rebaseline v0.33/v0.34, foundations/anchors, Phase 1 completion/regression | Nhiều Day là review/retest/no-production-delta, không phải 21 feature mới |
| D100–107 | Rescue expand/select/preview/location, backend owner/flags, privacy/regression | D103 Android addendum 17/09 ghi 15/15 PASS; phạm vi GPS/permission/accessibility, không phải toàn-App AppSec |
| D108–112 | Adoption filter/details/request/MyRequests/chat, preferences/profile, feature TEST | D112 gate 21/09 PASS; 1 mobile live-backend và 10 DB test skip được khai báo, không tính PASS |
| D113–129 | Fix/P2A, state coverage, responsive/cross-platform, E2E, nonfunctional, release | Chưa mở theo checkpoint D112. D127 security/privacy TEST có ích nhưng quá rộng để thay cả chương trình AppSec |

Lưu ý hồ sơ: bảng đầu ledger còn D64/65 NOT STARTED và các đoạn Day103 BLOCKED lịch sử; phần closure/gate sau đã thay thế. Một số TEST Day từng FAIL và được FIX Day tiếp theo đóng. Không tự biến mọi row lịch sử thành PASS, cũng không lấy row cũ làm blocker mới. D112 hiện là gate cuối; D113 NOT_STARTED.

## 4. Bản đồ chức năng và đối tượng phải bảo vệ

| Nhóm chức năng hiện có | Dữ liệu/quyền chính | Các phép thử security cần bổ sung hoặc tái xác minh |
|---|---|---|
| Auth/register/verify/login/refresh/logout | Mật khẩu, email, token, session, return route | Brute-force nhiều IP, replay/rotation, revoke mọi thiết bị, session cross-instance, token type/issuer/audience, enumeration, redirect |
| Home/Profile/Pet CRUD/detail | Owner, thông tin người dùng/thú cưng, microchip/ảnh | User B đọc/sửa/xóa pet A, mass assignment owner, late-response sau đổi tài khoản, cache/draft trên thiết bị |
| Vet discovery/detail/review | Vị trí tìm kiếm, ảnh review, helpful/report | Upload giả MIME/metadata, URL ngoài, spam review/report, giới hạn tìm kiếm tốn tài nguyên, safe external intents |
| Health/events/reminders | Hồ sơ sức khỏe thú cưng, lịch, notification | Owner qua petId/reminderId/eventId, timestamp/timezone, worker replay/duplicate, dữ liệu trên lock screen |
| Rescue browse/create/draft/publish/map | GPS chính xác, địa chỉ, chủ ca, trạng thái | Flag-off ở server, BOLA mọi route, private field không lọt response/log/event/media, scrape map, publish/status race |
| Rescue comments/discussion | Nội dung người dùng, ảnh/video, owner | Cross-owner edit/delete/media attach, content limits, notification recipients, moderation/abuse |
| Adoption filter/deck/profile/requests | Điều kiện nhận nuôi, quan hệ adopter/shelter | Role spoofing, request B, duplicate/idempotency, state-transition bypass, filter/pagination abuse |
| Shelter chat/read/unread/media | Nội dung hội thoại, người tham gia, URL ảnh | Outsider API + outsider direct object URL, removed participant, expired link, closed thread, media ownership, local drafts |
| Preferences/privacy/profile controls | Mặc định riêng tư, consent, session lifecycle | Client false→true bypass, preference race, logout cleanup, giữ/xóa dữ liệu, thông báo không lộ nội dung |
| Backend/DB/storage/worker/CI/release | Secret/service role, SQL grants, artifacts, signing keys | Least privilege, environment isolation, safe logs, quota, supply chain, restore/rotation/incident drills |

Không coi OAuth, push delivery thật, account deletion hoặc admin portal là đã hoàn thiện chỉ vì có tên trong UI/code. Social login có flag mặc định off; notification permission/delivery và account deletion còn giới hạn trong hồ sơ D111. D130 phải khóa chính xác surface production-enabled.

## 5. Phát hiện cần ưu tiên

Các mức dưới đây là **độ ưu tiên xử lý sau code review**, không phải CVSS hoặc tuyên bố đã khai thác production. Không sửa lại kết luận gate lịch sử bằng phát hiện mới.

### SEC-01 — Media chat bị đưa vào luồng public — ưu tiên cao nhất

**Confirmed/source:** `adoption_chat` nằm trong danh sách purpose hợp lệ tại [rescue-media-service.ts:239](<D:/My Playground/PawMate/backend/src/services/rescue/rescue-media-service.ts:239>). Completion không phân nhánh quyền riêng tư, gọi `writePublicObject` tại [dòng 478](<D:/My Playground/PawMate/backend/src/services/rescue/rescue-media-service.ts:478>). Storage thiết lập public bucket và public URL tại [rescue-media-storage.ts:92](<D:/My Playground/PawMate/backend/src/infrastructure/rescue-media-storage.ts:92>), với cache một năm. Chat repository trả `media.publicUrl` tại [prisma-chat-repository.ts:25](<D:/My Playground/PawMate/backend/src/features/chat/persistence/prisma-chat-repository.ts:25>).

**Tác động suy luận:** participant-only chat API không bảo vệ file khi người ngoài đã có URL public. Không cần đoán UUID để coi URL là thông tin nhạy cảm; URL có thể được chia sẻ/log/cache. Chưa xác minh object thật hoặc cloud bucket hiện tại.

**Hướng xử lý D132/D134:** phân loại public/private theo purpose và parent resource; ảnh chat private, kiểm tra participant trước cấp read URL ngắn hạn hoặc proxy; test outsider GET trực tiếp và expiry/revocation. Có migration/quarantine/cache invalidation cho object cũ; không đổi cả bucket thành private rồi làm hỏng ảnh public. Không hứa thu hồi các bản đã bị bên nhận tải về.

### SEC-02 — Review photo chưa đạt chuẩn kiểm tra media chung — ưu tiên cao

**Confirmed/source:** [review-photo-storage.ts:97](<D:/My Playground/PawMate/backend/src/infrastructure/review-photo-storage.ts:97>) chỉ kiểm tra tên, declared contentType, base64 decode và size ≤5MB; sau đó upload nguyên bytes ở dòng 208. Không dùng MIME sniff/metadata sanitizer của Rescue. Luồng Rescue đã có kiểm tra MIME thực, integrity và strip metadata tại [rescue-media-sanitizer.ts:622](<D:/My Playground/PawMate/backend/src/infrastructure/rescue-media-sanitizer.ts:622>).

**Rủi ro:** MIME giả, metadata GPS trong review photo, xử lý ảnh bất thường. Chưa chứng minh XSS/RCE; không đánh đồng accepted bytes với code execution.

**D138/D141:** hợp nhất policy cho mọi image consumer; kiểm tra magic bytes và decode an toàn, dimension/pixel/processing budget, loại metadata, từ chối input malformed/empty; audit lại URL review được client gửi. Reuse bộ sanitizer/test hiện có thay vì tự viết parser mới khi không cần.

### SEC-03 — Production chưa fail-closed đầy đủ — ưu tiên cao

**Confirmed/source:** [env.ts:177](<D:/My Playground/PawMate/backend/src/config/env.ts:177>) chặn secret thiếu khi NODE_ENV=production, nhưng chấp nhận secret được truyền vào dù ngắn/đúng literal dev/trùng access-refresh; DB/Redis vẫn optional tại dòng 220. [app.ts:129](<D:/My Playground/PawMate/backend/src/app.ts:129>) chọn persistence theo sự có mặt URL và cho phép fallback service khi không có.

**Kiểm soát đã có:** auto-verify email fallback bị chặn rõ trong production tại [supabase-auth-gateway.ts:177](<D:/My Playground/PawMate/backend/src/integrations/supabase-auth-gateway.ts:177>); không báo nhầm thành bypass đang mở. JWT có verify signature và lookup session revoked/expired tại [auth-service.ts:955](<D:/My Playground/PawMate/backend/src/services/auth/auth-service.ts:955>).

**D131/D134:** ma trận startup invalid-config, cấm in-memory/dev adapters cho deployment production, secret quality/rotation/khác biệt môi trường, thuật toán/issuer/audience/token type/TTL được định nghĩa rõ. Kiểm tra DB/Redis failover và multi-instance. Thiếu kiểm tra khai báo algorithm không tự đồng nghĩa chấp nhận `alg=none`.

### SEC-04 — Chưa thấy quota/rate-limit bao phủ App — ưu tiên cao

Trong các route/app/config hiện đọc chưa có limiter phân tán chung. Login có max-attempt/lockout; pagination và upload có size bound. Các kiểm soát này không thay quota theo account/IP/action cho register/resend, review/report, map searches, upload ticket/complete, chat và adoption requests. Edge protection live chưa kiểm tra.

**D133/D145:** giới hạn nhiều lớp, retry-after, Redis atomic, trusted proxy đúng, quota byte/cost và concurrency/time budgets. Không chỉ khóa tài khoản theo IP gây DoS người dùng thật. Đây là nhóm rủi ro tiêu thụ tài nguyên/chi phí mà [OWASP API4](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/) yêu cầu đánh giá.

### SEC-05 — Draft nhạy cảm lưu plaintext và thiếu policy vòng đời — ưu tiên cao/trung bình theo dữ liệu

**Confirmed/source:** [adoption_request_chat_draft_store.dart:84](<D:/My Playground/PawMate/mobile/lib/features/adoption/data/adoption_request_chat_draft_store.dart:84>) ghi JSON vào SharedPreferences; chat tương tự dòng 137. Nội dung gồm điều kiện sống và chat text/media context. Key có owner scope là điểm tốt, nhưng base64 key không phải mã hóa. Có clear theo draft sau submit/send; chưa thấy purge-all-owner/TTL/crypto cho toàn bộ draft store. D111 cleanup preference cache không chứng minh adoption disk drafts đã được xóa.

[Android manifest:6](<D:/My Playground/PawMate/mobile/android/app/src/main/AndroidManifest.xml:6>) chưa khai báo policy backup/data extraction của app. Cần xét merged release manifest và backup/restore thật; không khẳng định file đã bị backup. Android có quy tắc riêng cho cloud backup và device transfer: [Android Auto Backup](https://developer.android.com/identity/data/autobackup).

**D139/D141:** phân loại dữ liệu, giảm lưu, TTL, encrypted local store nếu cần, key trong platform secure storage, purge on logout/account switch/delete, xóa/di chuyển cache và private thumbnails, backup exclusion có proof. Không mã hóa mọi setting không nhạy cảm hoặc tự tạo thuật toán crypto.

### SEC-06 — Release networking/platform guard chưa đồng nhất — ưu tiên trung bình, cao nếu build sai cấu hình

[app_dio.dart:20](<D:/My Playground/PawMate/mobile/lib/core/network/app_dio.dart:20>) nhận override URL không validation và default HTTP local cho mọi mode; [system_proxy_override_io.dart:6](<D:/My Playground/PawMate/mobile/lib/core/network/system_proxy_override_io.dart:6>) có build flag proxy nhưng không ràng buộc kDebugMode. Đây là khoảng trống guard, **chưa chứng minh bypass certificate validation**.

Đã có script CI validate HTTPS và D78 release config guard, ký release fail-closed; không nói ứng dụng release hiện đang gửi HTTP. D144 phải đưa guard vào đường build/runtime chuẩn và chứng minh trên signed artifact: không HTTP/dev proxy/test launcher, không trust-all certificate, đúng exported components/ATS/intent/Keychain/Keystore. Pinning là lựa chọn dựa trên threat model và rotation, không phải yêu cầu mặc định mọi host.

### SEC-07 — RLS, service role và phân quyền cần bằng chứng toàn diện — ưu tiên cao, coverage gap

Có SQL hardening/RLS/revoke tại Day34/36/50/51/59 và owner/participant checks trong API. **Không kết luận toàn DB đang thiếu RLS.** Nhưng proof fresh cho tất cả tables, functions, views, storage và realtime ở deployment hiện tại chưa có trong lượt review; các DB skip D112 phải chạy thật trước security closure. D99 từng chạy conditional logout + DB10/10, không có nghĩa kết quả đó áp dụng mãi cho source sau này.

**D135–137:** ma trận anonymous/user A/user B/shelter A/shelter B/worker, direct REST/DB/Storage và API; least privilege runtime/migration roles; kiểm tra RLS policy bypass bằng service role, không dùng service-role success để chứng minh isolation. Supabase nêu rõ service key có thể bypass RLS: [Database RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

### SEC-08 — CI/security operations chưa thành gate bắt buộc — ưu tiên trung bình/cao

[ci.yml](<D:/My Playground/PawMate/.github/workflows/ci.yml>) có lint/test/debug build nhưng vẫn mang fallback scaffold/if-present; trong workflows đã đọc chưa có security suite/SAST/secret-scan/SBOM/dependency audit bắt buộc. Day111 đã vá advisories dependency; D112 ghi 0 high/critical và 1 low dev, không phải fresh vulnerability scan trong lượt này.

[Dockerfile](<D:/My Playground/PawMate/backend/Dockerfile>) cài dependency đầy đủ, chưa khai báo non-root USER và dùng mutable base tag; cần đối chiếu deployment thực tế trước kết luận container đang chạy root. [index.ts:6](<D:/My Playground/PawMate/backend/src/index.ts:6>) chỉ cấu hình log level, chưa có policy redact tập trung. Không khẳng định logger mặc định đã log password/body; phải dùng secret canary để kiểm tra. Fastify hỗ trợ redaction qua logger: [Logging](https://fastify.dev/docs/latest/Reference/Logging/).

**D142/D143/D146:** security CI fail-closed, pin toolchain/actions, attest/SBOM, least-privilege CI; log redaction/audit events/retention; secret rotation và restore diễn tập, alert abuse; inventory worker/web/external integrations. Không coi npm audit sạch là đủ AppSec.

### SEC-09 — Privacy lifecycle và chống lạm dụng sản phẩm chưa hoàn chỉnh — cần quyết định sản phẩm

500m public location blur, default privacy và consent đã có. Chưa có contract toàn diện về exact-location retention, draft/media orphan cleanup, account deletion/export và ai xử lý report/abuse; account deletion được D111 ghi ngoài v1. Đây là phạm vi mới cần PO duyệt, không được tự bật một nút xóa dữ liệu hoặc tự đặt thời hạn lưu giữ.

**D140:** khóa retention/deletion/legal-hold/consent và vận hành report phù hợp thật với sản phẩm. Private data phải được bảo vệ qua API response, media, logs, backup và notification; không chỉ làm mờ marker. Không chứng nhận tuân thủ pháp lý từ code review này.

## 6. Vì sao cần Day mới thay vì chỉ D127

D127 đang gộp performance, security, privacy, data integrity vào một TEST Day; D128 fix và D129 release. Những gap trên cần thay đổi component/persistence/storage, negative integration tests và proof signed-device/staging. Không hợp lý để dồn toàn bộ implementation vào Day127 hoặc làm pentest sau release.

Khuyến nghị dùng [ASVS 5.0](https://github.com/OWASP/ASVS) làm baseline web/API theo applicability, [MASVS](https://mas.owasp.org/MASVS/) cho mobile (storage, auth, network, platform, code, privacy), cộng API abuse cases. D130 khóa phiên bản, control ID, scope và lý do N/A; **không claim được chứng nhận OWASP**.

## 7. Bước tiếp theo đề xuất

1. Duyệt roadmap security addendum, giữ nguyên ID/scope Day113–129 và gate lịch sử.
2. Ưu tiên D130–134 để xử lý các đường rủi ro rõ nhất. Nếu có người dùng/dữ liệu thật đang dùng media chat, kiểm tra deployment và containment bằng lane riêng được cấp quyền; không chờ release mới xử lý.
3. Chốt staging disposable có DB/Redis/Storage, hai owner/hai shelter và test-only fixtures; Mac/iPhone cho iOS proof trước khi hứa ngày hoàn thành.
4. Các Day security còn lại nằm trước security regression D127 và release D129. Chỉ mở Day tiếp theo khi gate trước PASS; test thiếu môi trường giữ BLOCKED, không lấy skip làm PASS.

Rà soát này hoàn tất ở mức repository và hồ sơ. Không thay code, không tái mở Day103, không tự khởi động Day113 hay Day130.
