# Day137 — provider scope đã hoàn tất; toàn Day vẫn PARTIAL

Phạm vi provider được owner duyệt đã đạt **PASS_PROVIDER_SUBSET** và cleanup PASS. Không mở Day113/138. Không gọi đây là full endpoint × role × resource-state acceptance.

## Kết quả mới được xác minh

| Phần | Kết quả | Giới hạn |
|---|---|---|
| Verify-email | 5 contexts positive và 5 consumed-token replay: 10 assertions PASS; 25 field assertions | Chỉ Auth subset của r20; toàn r20 runner exit1 vẫn FAIL do lỗi harness ticket |
| Ticket/complete và shelter revoked | R21 runner exit0:102 assertions PASS;18 field assertions | Production handlers dùng Fastify inject, SQL/PostGIS/Redis thật và Supabase SDK thật; không phải deployed HTTP transport |
| Revoked binding | Đủ184/184 requirement IDs duy nhất:92 từ r18 và92 từ r21 | Không thay full resource-state coverage |
| Harness |147 PASS/0skip; final media typecheck exit0 | Synthetic validator tests không phải testcase sản phẩm |
| Cleanup/integrity | PASS;265 files freeze/hash/second-read,414 prior files và1105 protected paths khớp | Secret pattern scan có positive control, không phải phân loại PII tuyệt đối |

Verify-email dùng Admin generateLink signup không gửi email, xác nhận qua production gateway; đối chiếu SQL user subject, emailVerified, JWT sub và provider email_confirmed_at. Token đã dùng bị từ chối. Không giả định API verify-email có RBAC bearer khi source không có.

Media: tạo ticket cho bốn authenticated caller, kiểm tra owner/key/session binding và chưa có object. Một ảnh synthetic hợp lệ được PUT bằng signed URL thật; production complete đọc staging bytes, sanitize, upload derivative thật, cập nhật SQL rồi xóa original. Public bytes/hash khớp sanitizedSha256 trong upload session; metadata tEXt bị loại bỏ, PNG IHDR1×1. Source hiện không populate width/height SQL, nên oracle giữ null thay vì tự invent dimension persistence. Ba foreign caller bị từ chối404, SQL/outbox unchanged.

## Failure history và giới hạn correction

R20: ticket endpoint đã trả201 đúng `{data:ticket}`, harness đọc sai top-level nên FAIL. Source-derived correction đọc `.data` trong một harness version mới; R21 PASS. R20 Auth subset được validator chấp nhận độc lập; không biến cả run thất bại thành PASS, không tạo thêm Auth account để chạy lại.

Full aggregate closure thất bại hai lượt: thiếu field-assertions.json của historical zero-field r11, rồi r18 sau một correction chưa đầy đủ. Đây là **TEST_DEFECT**, không phải provider/product failure. Giữ cả raw failure, dừng nhánh `STOPPED_CORRECTION_BUDGET_EXHAUSTED`; không sửa tiếp hoặc chạy lại closure đó. Provider subset/provenance freeze không chạy lại phần tổng số assertion/baseline bị dừng. Vì vậy **không nghiệm thu aggregate688/179 hay325/325 mới trong report này**. Last valid frozen rollup vẫn576/136 assertions và315/325 status-compatible baseline; positive provider slices mới có proof riêng cho10 khoảng trống cũ.

## Scope, budget và rollback

Envelope800 request/40phút/reserve40, dùng199 gồm121runtime+78cloud; cleanup26 là subset, không cộng thêm. First dispatch09:37:38.930Z, last09:41:20.184Z, closed10:00:56.265Z; deadline10:17:38.930Z. CLOSED/FROZEN, không reset/reuse.

Đã dùng đúng5 synthetic Auth users và2 physical image objects; tất cả delete/readback0. Remote fixture mutation này nằm trong scope đã duyệt; không ghi dữ liệu người dùng thật hoặc object có sẵn. Không gửi email. Bucket configuration SHA trước/sau khớp. Không sửa production source, policy/schema/bucket/config/flags hoặc gate Day136. Worktree vẫn có thay đổi cũ của người dùng; protected-content hash dùng làm baseline, không tuyên bố Git clean.

SQL/Redis fixture readback0, owned postgres/redis đã dừng, data dirs bị xóa đúng run, ports55447/56387 và provider writers trống. Không raw evidence upload, commit, push hay deploy.

## Day137 còn thiếu gì

1. Hoàn thiện concrete payload/expected-field/SQL/state recipes cho tám resource families. Contract549 vẫn draft; baseline status và revoked coverage không thay state/field acceptance.
2. Branch coverage68.25% là artifact lịch sử còn dưới80%; chưa có proof mới đạt gate. Build/lint/dependency audit lịch sử chỉ được source-rehash, không gọi là lượt chạy mới. DB4 mỗi runtime run10PASS/0skip được giữ, không tính các suite lặp thành testcase mới.
3. Nhánh aggregate closure bị dừng sau cùng lỗi tái diễn. Bước tiếp đúng là rà inventory optional artifacts của tất cả historical runs bằng local test trước một correction được giao riêng; không boot cloud để sửa lỗi tổng hợp.

LSP TypeScript/Biome không được cài; không tự cài global toolchain. Local node tests/typecheck thực đã chạy, nhưng không claim LSP diagnostics PASS. No next Day while exit_gate_passed=false.

## Artifact đã khóa

- [Provider proof](<D:/My Playground/PawMate/output-evidence/security/day137/d137-provider-subset-freeze-20261002-r1/provider-validation.json>)
- [184 revoked bindings](<D:/My Playground/PawMate/output-evidence/security/day137/d137-provider-subset-freeze-20261002-r1/revoked-state-validation.json>)
- [Cleanup/provenance](<D:/My Playground/PawMate/output-evidence/security/day137/d137-provider-subset-freeze-20261002-r1/cleanup-provenance-validation.json>)
- [Acceptance PARTIAL](<D:/My Playground/PawMate/output-evidence/security/day137/d137-provider-subset-freeze-20261002-r1/acceptance-validation.json>)
- [Frozen manifest](<D:/My Playground/PawMate/output-evidence/security/day137/d137-provider-subset-freeze-20261002-r1/evidence-manifest.json>)
- [Repeated aggregation failure](<D:/My Playground/PawMate/output-evidence/security/day137/d137-provider-closure-first-failure-20261002-r1/repeated-failure.json>)

Rule retrospective: failure-preservation, scope/fixture caps, no-PASS-with-missing-proof và one-correction-stop đã có trong AGENTS. Không thêm permanent rule/memory. Optional-evidence inventory/test phải làm trước khi chạy lại aggregate, là task-local repair requirement, không phải lý do giảm acceptance.
