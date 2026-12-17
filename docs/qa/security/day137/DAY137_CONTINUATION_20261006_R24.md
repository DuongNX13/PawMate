# Day 137 — R24: sửa harness trước kiểm thử provider

Day 137 vẫn **BLOCKED / IN_PROGRESS, 305/325 canonical đã nghiệm thu**. Lượt này hoàn tất một phần chuẩn bị offline, không có ca provider mới được nghiệm thu và không mở Day tiếp theo.

## Đã thực hiện và kiểm chứng

| Lỗi harness | Bằng chứng trước sửa | Sửa trong phạm vi test-only | Bằng chứng sau sửa |
| --- | --- | --- | --- |
| Guard yêu cầu header `x-upsert=false`, nhưng SDK cài trên máy bỏ header khi không upsert | SDK thật + transport synthetic: exit 1, `null !== 'false'` | Chấp nhận thiếu header hoặc literal false; vẫn từ chối true | SDK compatibility test PASS |
| `detected_size_bytes` bị so với derivative 69 byte thay vì original 114 byte | Service/sanitizer/repository mapping production chạy offline: exit 1, `114 !== 69` | Bind SQL và DTO size với original; derivative giữ hash/count riêng | Native contract test PASS |
| DTO bị bắt buộc width/height dù production không lưu optional fields | Native mapper bỏ dimensions: exit 1 tại `DTO_KEYS` | Exact DTO keys theo persisted optional geometry; đọc PNG IHDR từ derivative riêng, giữ file/hash | Native contract test PASS |
| Oracle bỏ lọt sai kiểu Auth DTO và field dư trong deny DTO | Bốn mutation tests fail vì không ném lỗi | Bind authProvider/displayName với SQL; exact keys cho denial/error | Bốn mutation tests PASS |

Focused suite cuối: **38 tests PASS, 0 fail, 0 skip**, command exit 0. TypeScript `--noEmit` và PowerShell parser đều exit 0. Hai native contract tests dùng code production thật nhưng **transaction/storage transport synthetic**: chỉ chứng minh harness tương thích, không được tính SQL/provider acceptance.

Reviewer `/root/r24_harness_safety_review` dùng context mới, cùng model, không kế thừa implementation conversation. Initial review phát hiện F1/F2/F3; focused re-review xác nhận cả ba resolved, `NO MATERIAL FINDINGS` trong đúng phạm vi fixes. Không phải full security sign-off. Reviewer không gọi cloud, đọc credentials hoặc khởi động hạ tầng.

## Contract và điều kiện dừng

Đã tạo contract mới cho đúng 15 ID: C011 verify-email, C053 upload-ticket, C054 upload-complete × năm vai trò. Source fingerprint vẫn `a4e523ba131b824ef6ae1a2619e13b677acc847ec6a2e7330273ad813959731a`; 1107 source files rehash khớp trước/sau. Production, router, flags, lockfile và gate D136/R23 không đổi.

Envelope đang **PENDING_EXACT_SCOPE**, chưa có clock/budget thực. Đề xuất giới hạn một lượt provider: 45 cloud calls tổng (32 ordinary + 13 cleanup reserve), 80 API nội bộ, 60 phút tổng gồm cleanup/freeze; tối đa năm Auth fixture `@pawmate.test` tạo bằng generateLink không gửi email và hai object synthetic do run sở hữu. Chỉ xóa fixture đó và đọc lại xác minh; không sửa policy/bucket/config hoặc dữ liệu có sẵn. Tối đa một correction có bằng chứng cho mỗi failure class, mọi failed call tính budget. Không hồi sinh budget/deadline R23.

Đã thực thi runner với pending authority: **exit 1 đúng thông báo quyền còn thiếu**, không tạo request-budget, runtime directory hay hạ tầng. Preparation validator: 1 positive + 6 negative controls PASS. Cloud calls = 0, runtime API calls = 0, canonical bindings thêm = 0. Cần affirmative approval đúng envelope trước lượt Auth/provider mới; lời “tiếp tục” không được tự ghi thành approval cho scope này.

Finalizer mới được gọi tự động ngay sau cleanup trong runner, có deadline guard và controlled counterfactual đỏ/xanh. End-to-end provider/cleanup/finalizer thật **chưa chạy**. Không dùng unit PASS để kết luận những phần đó đã đạt.

## Phần còn thiếu của toàn Day

- 15 native/provider baseline vừa chuẩn bị chưa chạy; năm photo R23 vẫn staged do closure muộn, không promote hoặc replay ngầm.
- Full 59 applicable-state/field/effect/privacy coverage, private public-path bypass hiện tại, early-security sign-off và delta checklist vẫn chưa đóng. R24 focused review không thay thế review toàn bộ acceptance catalog.
- Full quality/sign-off chưa PASS: evidence R13 được giữ ở source fingerprint cũ đã xác minh, không gọi là mới chạy lại; coverage-policy/complexity disposition vẫn mở. Lượt này chỉ chạy focused tests, explicit producer typecheck và parser; không build/lint/audit/coverage toàn repo hay CI mới.
- Thứ tự roadmap giữ **D137 → D113–126 → D138–147**; D138 còn cần D126 PASS. Không bắt đầu Day tiếp theo.

## Evidence

- [Contract](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24/contract.json>) và [envelope pending](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24/envelope.json>).
- [Preparation validation](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-controls-20261006-r24/preparation-validation.json>): schema/hash controls và runner refusal trước clock.
- [SDK RED](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/red-sdk-validation.json>), [native contract RED](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/red-native-validation.json>), [DTO mutations RED](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/red-dto-validation.json>), [GREEN cuối](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/green-fixed-validation.json>).
- [Review độc lập ban đầu](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/independent-review.md>) và [focused re-review](<D:/My Playground/PawMate/output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/independent-review-followup.md>).
- [Gate R23 nguyên trạng](<D:/My Playground/PawMate/docs/management/gates/D137-SECURITY-PROGRESS-20261005-R23.json>) giữ 305/325 và mọi failure/deadline cũ.

## Rule retrospective

Candidate rule: native oracle không lấy positive fixture tự viết làm nguồn chân lý. Why: suite 32/32 xanh vẫn lặp hai giả định sai. Proposed rule: bổ sung contract probe lấy output từ production caller/mapper và lưu counterfactual RED/GREEN trước cloud. Trigger/scope: acceptance harness riêng Day137. Verification: native mapping probe + independent re-review. Cost/risk: hai local tests, không cloud. Duplicate check: cụ thể hóa regression counterfactual gate đã có; chưa lưu hoặc sửa permanent rule.
