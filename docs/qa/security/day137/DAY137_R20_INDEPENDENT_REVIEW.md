# Day 137 R20 — Independent review

Ngày 2026-10-05. Reviewer `/root/day137_r20_independent_review`, cùng model với coordinator, context mới `fork_turns=none`. Reviewer nhận yêu cầu và raw/versioned artifacts, không nhận kết luận của tác giả trước khi kiểm tra. Chỉ đọc/replay local, không DB boot, cloud, delegate hoặc sửa artifact. Đã dừng ở giới hạn 16 shell/read/test calls.

## Disposition

**CHANGES REQUESTED cho catalog; private-media hỗ trợ 25 recipe và 5 canonical binding có giới hạn. Full Day 137 vẫn PARTIAL/BLOCKED.**

### P2 — Staging binding không khớp native fixture

`consolidate-day137-acceptance-r20.mjs:138` bind theo nhãn recipe. Producer và cả năm raw SQL dùng media status `verified`, object nằm trong private bucket. Vì vậy recipe có tên staging không chứng minh upload pending/staging. Catalog chưa claim product PASS không loại bỏ lỗi mapping. Giữ lịch sử nguyên trạng; bổ sung concrete staging fixture, không relabel evidence cũ.

### P2 — Validator chưa kiểm tra binding tồn tại

Validator R20 chấp nhận `caseId=NONEXISTENT`, plan/oracle không tồn tại, hash sai và URL không liên quan. Đây là lỗi catalog/TEST_DEFECT, chưa phải bypass production. Cần xác minh case duy nhất trong plan, SHA/byte count, identity, expected oracle và native-state predicate; negative controls phải từ chối các mutation này.

## Kiểm tra đã thực hiện

- Oracle replay 25/25 raw cases PASS, tổng 444 assertions; 50 response/SQL references đúng SHA/bytes.
- Hai member nhận PNG 114 bytes, SHA `502710ef2d0517db28cbe203db1d31d78e503fce0b02f1147ee7e658b11f4fe0`; denials đúng 401/404/error/cache. 28 bảng và native rows không đổi.
- Năm canonical mới khớp `D137-C001-*`, role/method/status và raw refs; không suy rằng 300 binding cũ đã được reviewer nghiệm thu lại.
- Bootstrap tests 3/3 và URL tests 2/2, exit 0, không skip. Red logs giữ lỗi provider-deletion/double-slash.
- 1.107 protected source files không drift; 121 frozen artifacts đúng hash/bytes ở hai lần đọc.
- Cleanup SQL/Redis/object còn 0, process/port/data cleanup đạt, metadata private bucket trước/sau giống nhau.

Run vẫn FAIL/exit 1 do public-path double-slash bị allowlist chặn trước provider call. Không đổi whole-run verdict. SHA executed producer `06e9df79225d8a9e02fea70a0b37b6fc1e2f8b0fac8145349173c5565a60d6f8`; current corrected producer `fc2b17fe8c1ac476141d52e401415a96aa39a5808e2456c87f73e70d9dc73c80`; consolidator được review `e1144389289c23deb7f463fa7c058ca772da7561102ea5889cd61c1ef9182db5`.

## Historical reuse và giới hạn

R11 private-object-proof hash `b2f512016fe8f86962012c8e126e200a3998bf3a8520fdbb317c45074958e678` chứng minh public-path 400/no private bytes và owned cleanup ngày 02/10. Không chứng minh current R20 public path: fingerprint/fixture/key khác và probe R20 chưa chạy. Không promote state đó bằng reuse hiện tại.

25 recipes không phải 25 native-state predicates độc lập; anonymous revoked không có session để revoke; wrong-thread dùng ID không tồn tại. Upload/complete, provider-auth, review-photo và full-Day gates nằm ngoài private proof này. Hai finding chưa được coi đã đóng cho tới khi correction có RED/GREEN và scoped re-review. Không có material simplification finding. Không đề xuất rule trùng với native-oracle/stale-proof rules đã có.

## Raw anchors

- `output-evidence/security/day137/d137-local-private-20261005-r20/{plan,cross-role-results,first-failure,cleanup,fixture-cleanup,provider-cleanup}.json`
- `output-evidence/security/day137/d137-private-media-20261005-r20/{acceptance-validation,canonical-bindings,evidence-manifest,freeze-validation}.json`
- `output-evidence/security/day137/d137-local-20261002-r11/private-object-proof.json`
- `output-evidence/security/day137/d137-contract-20261005-r20/{acceptance-contract,validation}.json`

Report ghi lại kết quả reviewer; không gán các thay đổi/kiểm thử sau review vào phạm vi đã review.
