# Day 137 — R16 Chat và R17 Rescue

Day137 vẫn **BLOCKED / IN_PROGRESS**, chưa mở Day tiếp theo. Có **300/325** tổ hợp route–role baseline được bind vào bằng chứng đủ field/effect; **25** còn lại liên quan verify-email, media upload/complete, private Chat bytes và Vet review-photo. Full applicable state/privacy/quota/signoff phải nghiệm thu riêng, không suy ra từ số baseline.

## Kết quả mới

- R16 Chat: 125/125 ca, 6568 assertions; exact 67 ca prefix + 58 ca suffix. Lỗi fixture duplicate mediaIds được sửa một lần, giữ first-failure. 171/250 requests trên một clock, cloud/model 0. 15 baseline mới; 393 artifact frozen.
- R17 Rescue: 290/290 ca, 14284 assertions, native exit 0; 40 baseline mới. 376/550 requests, không correction và cloud/model 0. 651 artifact frozen, second-read hash đạt.
- Rescue kiểm chứng public cell projection khác exact GPS riêng tư; quyền owner/outsider/anonymous/hai shelter; CAS, publish case/private location/media/status/outbox nguyên tử; comment visible-only; idempotent replay/concurrent; direct API flags-off. Media seed metadata không phải provider byte proof.
- Mỗi lượt DB4 thực thi 4 suites / 10 PASS / 0 skip. Fixture SQL/Redis bằng 0; sáu cleanup flags true, kiểm tra lại port/PID/data không còn tài nguyên sở hữu.
- Source 1107 protected files giữ fingerprint `a4e523ba131b824ef6ae1a2619e13b677acc847ec6a2e7330273ad813959731a`; không sửa production trong R16/R17.

## Kiểm tra chống false PASS

R17 có 6 local/pack tests PASS và negative controls cho thiếu ca, stale source, hash sai, native nonzero, cleanup thiếu, session revoked sai, GPS leak, publish thiếu private location, area leak, comment bị lộ, CAS/outbox/idempotency sai. Positive pack là 290 ca runtime thật; fixture local chỉ kiểm tra validator, không tính thành device/API acceptance.

## Còn thiếu

1. 25 baseline cuối: 5 verify-email, 5 private Chat download, 10 upload/complete, 5 Vet review-photo.
2. Reconcile historical provider/quota proof với source cuối và oracle cụ thể; không thay real bytes bằng media metadata.
3. Khóa full applicable state contract, early-security signoff và delta checklist D113–126.

Không reset envelope cũ, không ghi đè gate lịch sử. Theo dependency roadmap, sau D137 PASS mới có entry hợp lệ cho D113–126; D138 còn cần D126 PASS.
