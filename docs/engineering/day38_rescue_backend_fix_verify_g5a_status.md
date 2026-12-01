# Day 38 - Rescue Backend Fix, Verify và G5A status

- Ngày thực hiện: 2026-07-22
- Day verdict: **PASS**
- G5A: **PASS**
- Product/BA approval: [recorded](../management/pawmate_product_owner_approval_2026-07-22.md)
- Evidence chuẩn: [`output-evidence/day38/final-20260722-1533`](../../output-evidence/day38/final-20260722-1533)
- Machine manifest: [`manifest.json`](../../output-evidence/day38/final-20260722-1533/manifest.json)

## Kết quả đã hoàn thành

- Đóng P1 dependency Day 37: toàn bộ tree dùng `fast-uri 3.1.4`; `npm audit --omit=dev --audit-level=high` trả 0 vulnerability.
- Thay rounding tọa độ bằng cell lượng tử hóa xác định `0.003°`; bound chính sách 500 m, không mô tả sai thành minimum displacement.
- Xử lý seam dateline theo miền `[-180, 180)` và tâm canonical `-180`.
- Chặn coordinate-like address; khi publish luôn tính lại `areaLabel` từ formatted address riêng tư, không tin nhãn draft cũ.
- Khóa contract hiện hành: public read + optional bearer; không public `contactChannel`; outbox chỉ claim producer-only.
- Không đổi Prisma schema, SQL migration hoặc Supabase storage policy.

## Verification

| Hạng mục | Kết quả |
|---|---|
| Clean chain migration/rollback/apply/idempotency/reapply | PASS |
| Focused PostgreSQL integration | 3 suite / 8 test PASS |
| Full backend | 32 suite / 247 test PASS |
| Privacy/repository/contract focused | 3 suite / 47 test PASS |
| Coverage toàn backend | Lines 85.44%; statements 85.36%; functions 89.56%; branches 69.83% |
| Coverage source thay đổi Day 38 | 100% (25/25 executable lines), gate `>=90%` |
| ESLint / build / Prisma validate | PASS / PASS / PASS |
| Dependency audit | 0 info/low/moderate/high/critical |
| Evidence redaction | PASS |
| Source DB safety | Read-only; fingerprint không đổi; DB disposable đã drop |
| Cloud parity | PASS qua chuỗi hash Day 36 -> current; không có cloud write/fresh-query claim |

Chi tiết từng gate: [Day 38 G5A matrix](../qa/rescue-backend/day38_g5a_gate_matrix.md). Defect ledger còn P0/P1 mở: `0/0`.

## Quyết định đã được phê duyệt cho G5A

Bốn lựa chọn kỹ thuật đã được implement/test và đã được Product/BA ký:

1. `G5A-DEC-AUTH-01`: Rescue list/detail public với bearer tùy chọn.
2. `G5A-DEC-PRIVACY-01`: cell `0.003°`, radius 500 m là uncertainty bound.
3. `G5A-DEC-CONTACT-01`: không public contact/CTA trong scope hiện tại.
4. `G5A-DEC-OUTBOX-01`: chỉ claim producer, không claim notification delivery.

Decision record: [Day 38 G5A product decisions](../architecture/day38_g5a_decision_record.md).

## Sign-off recommendation

- Backend/Codex technical gate: **PASS**.
- Product/BA semantics: **APPROVED**.
- Day 38: **PASS**; G5A: **PASS**.
- Day 39 vẫn giữ `NOT STARTED` vì G4B và các điều kiện D39-ENTRY chưa PASS.
- Không cần reopen Day 34, 35 hoặc 36; mọi delta được xử lý đúng trong Day 38.

## Successor approval proof — 2026-07-22

G5A đã được đối chiếu bằng artifact máy đọc được sau xác nhận
`G5A=APPROVE_ALL_4`:

- [g5a-product-approval-reconciliation-20260722.json](../../output-evidence/day38/final-20260722-1533/g5a-product-approval-reconciliation-20260722.json);
- SHA-256 `58F4D77F8D38940A08B0ABEAD13520D64624DBE045C1C086413AF3538F1BED2A`;
- verdict `G5A_PASS`;
- parent technical manifest SHA-256 `25B66518BB423898614582DA177BC581DD03AE704F7CA870CE4F45257ADEB9D6`.

Các quyết định vận hành liên quan cũng đã được khóa:
`W2=APPROVE_NO_USE_EXCEPTION`, `W3=APPROVE_77_ROWS_AND_7_SCREENS`,
`ALLOWLIST=APPROVE`, `SRS=ADOPT_V1.1`, `VOICEOVER=G4C`. Không có quyết định
nào trong nhóm này cho phép bật Day 39 khi G4B chưa PASS. G4B hiện còn
82 CTA, 7 Android TalkBack journey, post-change iOS proof và joint sign-off.
