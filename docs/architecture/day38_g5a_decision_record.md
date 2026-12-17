# Day 38 - G5A product decision record

- Ngày lập: 2026-07-22
- Trạng thái kỹ thuật: `IMPLEMENTED_AND_VERIFIED`
- Trạng thái phê duyệt: `APPROVED_PRODUCT_BA`
- Approval evidence: [Product Owner approval record](../management/pawmate_product_owner_approval_2026-07-22.md)
- Evidence kỹ thuật: [`output-evidence/day38/final-20260722-1533`](../../output-evidence/day38/final-20260722-1533)

Tài liệu này tách rõ “đã triển khai và kiểm thử” khỏi “đã được Product/BA chấp thuận”. Việc có code/test không tự động ký G5A.

## Các quyết định cần chốt

| Decision ID | Lựa chọn khuyến nghị và đang được triển khai | Lý do/evidence | Trạng thái Product/BA |
|---|---|---|---|
| `G5A-DEC-AUTH-01` | Giữ `GET /rescue/cases` và detail là public với bearer tùy chọn; mọi write/discussion vẫn authenticated/owner theo route | Khớp runtime Day 35-38; public mapper dùng allowlist và không trả exact/private data | `APPROVED` |
| `G5A-DEC-PRIVACY-01` | Public coordinate là tâm xác định của cell `0.003°`; `privacyRadiusMeters=500` là bound chính sách, không phải minimum displacement | Test deterministic cell, dateline, coordinate validation, address redaction và khoảng cách `<=500 m`; changed-source line coverage 100% | `APPROVED` |
| `G5A-DEC-CONTACT-01` | Không trả `contactChannel` hoặc private contact trong list/detail; chưa có public contact CTA; để scope sau | Live mapper/DTO hiện không có field; tránh mở dữ liệu riêng tư khi chưa có permission contract | `APPROVED` |
| `G5A-DEC-OUTBOX-01` | G5A chỉ claim atomic producer cho publish/comment/status; consumer, retry, acknowledgement và notification delivery nằm ngoài scope | Repository tạo đúng ba event; chưa có consumer/claim worker, vì vậy không được claim delivery | `APPROVED` |

## Điều kiện phê duyệt

Product/BA đã phê duyệt nguyên bộ bằng cách xác nhận rõ bốn Decision ID ở trên. Nếu thay đổi một lựa chọn, phải cập nhật SRS/API contract/code/test tương ứng rồi chạy lại G5A; không chỉ sửa nhãn trạng thái.

## Safety và giới hạn claim

- Không có schema hoặc storage-policy change trong Day 38.
- Không có cloud write; cloud parity dùng chuỗi hash bất biến từ proof Day 36 và clean-chain Day 37/38.
- Không claim notification delivery, mobile Rescue hoàn tất hoặc Day 39 đã mở.
- Feature flags Rescue vẫn fail-closed cho đến khi `SRS APPROVED AND G5A PASS AND G4B PASS`.

## Machine reconciliation checkpoint — 2026-07-22

Product/BA đã xác nhận `G5A=APPROVE_ALL_4`; bốn dòng quyết định ở trên là tập
được duyệt đầy đủ, không có decision ID bị revise.

- Machine artifact: [`g5a-product-approval-reconciliation-20260722.json`](../../output-evidence/day38/final-20260722-1533/g5a-product-approval-reconciliation-20260722.json).
- Artifact SHA-256: `58F4D77F8D38940A08B0ABEAD13520D64624DBE045C1C086413AF3538F1BED2A`.
- Verdict: `G5A_PASS`.
- Parent technical manifest SHA-256: `25B66518BB423898614582DA177BC581DD03AE704F7CA870CE4F45257ADEB9D6`.

Các approval đồng hành đã khóa: `W2=APPROVE_NO_USE_EXCEPTION`,
`W3=APPROVE_77_ROWS_AND_7_SCREENS`, `ALLOWLIST=APPROVE`,
`SRS=ADOPT_V1.1`, `VOICEOVER=G4C`. Chúng không tự động mở Day 39: G4B còn
82 CTA, 7 Android TalkBack journey, post-change iOS proof và joint sign-off.
