# Day 120 — Proportional Scaling: 21 supporting families

Ngày 19/10/2026. **PASS trong phạm vi Flutter widget/layout của Day 120.** Day 121 `READY_NOT_STARTED`, không được thực hiện trong lượt này. Đây không phải phê duyệt release hoặc nghiệm thu native cross-platform.

## 1. Kết quả và thay đổi thực tế

Đã xác minh 21/21 supporting families tại hai endpoint 360×800 và 430×932: **42 endpoint rows**, thêm **28 test IME/draft/CTA** và **2 test chạm mép nút chọn loài**, tổng **72 test Day 120 PASS**. Chạy chung với Day 118–119 đạt **171 PASS, không skip**.

Các màn đã có constraint width, media clamp, spacing token, wrap và scroll phù hợp. Vì vậy không tạo helper scaling toàn cục không có consumer, không thu nhỏ toàn màn hoặc font/vùng chạm theo một tỷ lệ máy móc. Bản audit lưu source/hash và rule cụ thể cho từng family. Typography token và TextScaler của người dùng được giữ nguyên; escape hatch xếp dọc các field ở chiều rộng hẹp là behavior có sẵn, không thêm breakpoint mới.

**Chỉ một file production thay đổi:** `create_pet_screen.dart`, thuộc màn Tạo/Sửa thú cưng. Vùng chạm thực của các lựa chọn Chó/Mèo/Khác chỉ cao 40dp dù parent khai báo tối thiểu 48dp. Đổi `MaterialTapTargetSize.shrinkWrap` thành `padded`, giữ nguyên species/submit/business logic. Test chạm ở mép dưới lựa chọn Mèo xác nhận mục đó thật sự được chọn tại cả hai endpoint; không chỉ đo kích thước parent.

Không đổi bottom navigation/shield Rescue, ảnh/assets, màu/font, IA, route, API, business model, feature flags, backend, lockfile hoặc SRS. Không gọi Supabase/browser/model/image generation, không chạy emulator hoặc tạo fixture cloud.

## 2. Coverage theo family

Mỗi dòng dưới đây có hai endpoint và ảnh checkpoint đầu/cuối. Ký hiệu IME là hai test mô phỏng keyboard inset 300dp, giữ draft đã seed và scroll tới CTA an toàn; **không phải nhập liệu bằng bàn phím native**.

| Family | Surface | Rule được reuse | IME |
|---|---|---|---|
| P1-01 | Onboarding | Hero clamp theo width, token gap compact, form fluid và scroll | Có |
| P1-02 | Login | Hero clamp, Wrap action, form fluid và scroll | Có |
| P1-03 | Register | Hero clamp, input/spacing token, scroll | Có |
| P1-04 | OTP | Illustration clamp, sáu ô giữ độ đọc, flexible gap, fixed Confirm | Có |
| P1-06 | Pet Create | Field stack khi inner width <340, paired fields khi rộng, target loài 48dp | Có |
| P1-11 | Write Review | Sheet scroll, wrap lý do/ảnh, safe/IME inset, Submit | Có |
| P1-13 | Add Health Event | Form fluid, date/time stack, scroll reserve, fixed Save | Có |
| P2-02 | Rescue Create | Field/map fluid, media wrap, fixed Continue | Có |
| P2-03 | Rescue Info | Multiline/privacy wrap, scroll, fixed Publish | Có |
| P2-06 | Comment | Bubble/image theo width, compact composer khi keyboard mở | Có |
| P2-07 | Status | Summary/explanation wrap, scroll, fixed Save | Không |
| P2-11 | Adoption Request | Consent/form fluid, scroll reserve, fixed Submit | Có |
| P2-14 | Notification Preferences | Grouped rows/wrap, scroll quiet hours, fixed Save | Không |
| P2-15 | Privacy Defaults | Group descriptions wrap, scroll, fixed Save | Không |
| P2-16 | Account Controls | Settings fluid, destructive row cuộn tới được, nav cố định giữ nguyên | Không |
| DT-02 | Pet Edit | Reuse Pet Create, seeded draft, target loài 48dp, fixed Update | Có |
| DT-06 | Reminder Editor | Sheet theo vùng còn thấy, compact gutter, dates stack, separate Save | Có |
| DT-07 | Vet Review List | Sheet .92, histogram/review fluid, expanded scroll list | Không |
| DT-08 | Report Review | Sheet .94, intrinsic summary/privacy wrap, scroll tới hai action | Không |
| DT-09 | Location Picker | Sheet/manual fields fluid, map clamp, counter, scroll/IME, Confirm/Cancel | Có |
| DT-10 | Adoption Filter | Intrinsic sheet, Wrap groups, fluid actions, scroll/SafeArea | Không |

DT-07 với cursor đã hết là collection read-only; không thêm CTA giả chỉ để đáp ứng test. Các first checkpoint có thể đã scroll tới field do fixture/ensureVisible; suffix `top` không có nghĩa mọi ảnh phải ở offset 0. Nội dung ngoài viewport ban đầu phải reachable qua scroll-end, không bị ép vừa toàn bộ lên một màn.

## 3. Kiểm thử cuối và oracle

| Kiểm tra | Lệnh/receipt | Kết quả |
|---|---|---|
| Responsive compare, không update golden | `responsive-final-r1`: `flutter test --no-pub --reporter=json` với ba file Day 120/118/119 | Exit 0; 72 +72 +27 =171 PASS/0 skip |
| Full regression/coverage | `full-coverage-final-r1`: `flutter test --no-pub --coverage --reporter=json` | Exit 0; **1.492 PASS +1 skip có sẵn** |
| Analyze | `analyze-r2`: `flutter analyze --no-pub` | Exit 0; No issues found |
| Android debug build | `build-debug-r1`: `flutter build apk --debug --no-pub` | Exit 0; APK đã lưu/hash, không cài/chạy trên device |
| Validator tests | `harness-r1`: `node --test scripts/qa/day120/validate.test.mjs` | Exit 0; **29 PASS** với positive/negative fixtures |
| Global HarnessAudit | `harness-audit-r1` | Exit 0; healthy, 0 finding; không có Day 120 story ID riêng nên không claim story acceptance |
| Acceptance / provenance / cleanup | `node scripts/qa/day120/validate.mjs accept120` | Cả ba PASS, 42 unique rows, fingerprint khớp và không có writer/process thuộc run |
| Visual SELF_CHECK | 56 lossless boards/112 ảnh cuối, 8 cặp legacy trước–sau | PASS; 112 ảnh cuối trùng byte với ảnh đã inspect, không resize |

Coverage dòng: **16.161/18.236 =88,6214%**. Một skip giữ nguyên là `production logout revokes refresh and access tokens across sessions` trong `auth_logout_api_integration_test.dart`; thiếu live backend integration proof, không được tính PASS. Bộ full mới cũng kiểm chứng lại 36 state references, 142 applicable bindings +8 source-backed N/A trên tổng 150 identity, giữ các C03/C04/C05 theo contract Day 116.

Validator từ chối endpoint thiếu/trùng, sai viewport/inset, thiếu IME/oracle, partial row, skipped/wrong-source test, source bị xóa hoặc delta ngoài allowlist, screenshot cũ/sai identity, widget bị gắn nhãn native. Có positive fixture và 29 tests xanh; không dùng validator chỉ gồm fixture âm tính.

## 4. First failures và counterfactual

- Lượt đầu có lỗi compile ở wrapper test; sau đó có oracle đo nhầm bounds của text đã transform và kiểm tra page phía sau modal. Đã giữ nguyên stdout/stderr/receipt, sửa harness theo current-route và transformed bounds, không sửa expected business behavior.
- OTP có animation đang chạy: dùng bounded pump thay vì chờ `pumpAndSettle` vô hạn. Privacy fixture được override local có khai báo để tránh timer/API không mock; không tính dữ liệu đó thành live proof.
- `native-target-oracle-r1` exit 1 phát hiện target loài thực chỉ 40dp trên P1-06/DT-02. Giữ lỗi và sửa đúng một thuộc tính production.
- Sau fix, full lần đầu chỉ còn 8 legacy golden mismatch của Pet Create/Edit. Chỉ cập nhật đúng 5 ảnh Pet Create và 3 ảnh Pet Edit liên quan, không update hàng loạt các anchor. Đã inspect từng cặp trước–sau không resize; thay đổi pixel khoảng 0,486–0,913%.
- `pet-edge-counterfactual-red-r1` exit 1 khi khôi phục có kiểm soát hành vi shrinkWrap cũ; `pet-edge-green-r1` exit 0. Sau phục hồi code padded, cả focused final và full final đều xanh. Không coi test chỉ xanh mà thiếu counterfactual là bằng chứng fix.
- `analyze-r1` chỉ còn ba missing-braces info trong test mới; đã sửa, `analyze-r2` sạch.
- Folder `golden-first-failures` đã giữ cả các diagnostic lịch sử có sẵn khi copy thư mục failures. **Không quy các ảnh lịch sử đó thành lỗi mới của Day 120**; index `legacy-comparisons` chỉ liệt kê đúng tám cặp được thay đổi.

## 5. Provenance, cleanup và rollback

Entry Day 119 PASS được xác minh 801 publication pins và source 780 trước thay đổi. Baseline Day 120 giữ **544 exact dirty preimages** gồm production/test và ledger/roadmap; không dùng HEAD thay thế worktree đang bẩn.

Final source inventory **824 file**, fingerprint:

```text
80366b9bba120370a5227b94338c61362b0582e2eb986db8af11f6b0b1772e87
```

Delta đúng allowlist: 20 Dart files (một production, còn lại test/fixture), 42 golden mới Day 120 và 8 golden Pet cũ liên quan; tổng 70 source delta. Exact preimage comparison xác nhận production chỉ đổi tap target và comment giải thích. Các historical pins thay đổi trong scope có snapshot gốc; các protected source ngoài allowlist khớp hash.

APK debug cuối: 201.486.084 byte; SHA-256:

```text
02916f6ad61a314e7c8e4ea85e88eb800fcabe6b5c3998eae733217c74bc254e
```

Cleanup quan sát process có scope bằng Win32_Process và kiểm tra sáu command receipts đã kết thúc: không có process/writer thuộc run đang hoạt động; không kill shared Gradle/analysis hoặc process khác. Không có device/cloud/settings cần restore vì lane không tạo hoặc thay đổi chúng.

Quét pattern private key/live token/JWT trên 34 stdout/stderr và 112 final semantics không có hit; đây không phải audit PII/bảo mật toàn app. Nội dung đã review là fixture local tổng hợp; không có upload external. Optional TypeScript LSP không được cài trên máy: dùng Node syntax/tests deterministic, không tự nâng toolchain hoặc cài dependency.

Rollback nếu cần: đối chiếu `baseline.json`, phục hồi **chỉ** đúng preimages/delta của lane; giữ nguyên evidence và thay đổi người dùng khác. Không chạy git reset/checkout, không tự rollback công việc đã nghiệm thu. Publication seal đóng hash/byte count và kiểm tra độ ổn định trước bàn giao.

## 6. Artifact và giới hạn

- [Gate Day 120](<D:/My Playground/PawMate/docs/management/gates/D120-EXIT-20261019.json>)
- [Responsive matrix 42 rows](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/responsive-matrix.json>)
- [Audit source/scaling 21 families](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/scaling-policy-audit.json>)
- [Acceptance validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/acceptance-validation.json>)
- [Provenance validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/provenance-validation.json>)
- [Cleanup validation](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/cleanup-validation.json>)
- [Visual review và byte-equality proof](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/visual-review.json>)
- [Index 56 boards nguyên kích thước](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/visual-boards/index.json>)
- [Index tám cặp legacy trước–sau](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/legacy-comparisons/index.json>)
- [Publication seal](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/publication-seal.json>)

Không claim independent review: đây là implementation **SELF_CHECK**. Không claim cập nhật Figma hay 191 Figma frames. Không claim native keyboard, TalkBack, GPS, real map, Android/iOS layout/device acceptance; Day 121 stress/adaptive primitives, Day 122 Android và Day 123 iOS vẫn giữ scope riêng. Dependency/security audit/CI mới không chạy trong lane không đổi dependency/backend/infrastructure này; không được suy diễn thành release/security sign-off. Không còn defect/blocker **trong scope Day 120 đã kiểm chứng**; không tự mở Day 121.

## 7. Rule retrospective

Không đề xuất rule vĩnh viễn mới: quy tắc hiện có đã yêu cầu đo vùng tương tác thật, giữ first failure và chứng minh counterfactual RED/GREEN. Lần này đã áp dụng các quy tắc đó bằng geometry + tap ở mép và negative validator fixtures; không cần thêm hướng dẫn trùng lặp.
