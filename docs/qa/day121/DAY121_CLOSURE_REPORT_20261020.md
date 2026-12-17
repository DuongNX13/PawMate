# Day121 — Closure 20/10/2026

## Kết quả

**PASS trong phạm vi Day121: widget stress và adaptive platform primitives.** Hai blocker D121-B01/B02 đã được xử lý và kiểm chứng lại trên source cuối. **Day122 NOT_STARTED**. Không suy diễn kết quả này thành Android/iOS native acceptance, TalkBack/VoiceOver, GPS/permission hệ thống, bàn phím phần cứng, live backend hoặc release readiness.

- [Gate hiện hành](<D:/My Playground/PawMate/docs/management/gates/D121-EXIT-20261020.json>) là addendum mới; gate BLOCKED19Oct và toàn bộ evidence cũ giữ nguyên.
- [Acceptance manifest](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/acceptance-manifest.json>) liên kết từng variant với test, receipt, golden, screenshot, metadata và semantics riêng.

## 1. Nguyên nhân và cách đóng blocker

### D121-B01 — Onboarding/IME: harness đo khi animation chưa hoàn tất

Diagnostic tái hiện đúng đường nhập/validation/IME300/scroll. Sau khi IME đổi constraint, một lần pump chỉ khởi động animation thu gọn hero. Tại điểm cuộn, scroll extent còn1240 và CTA.y82; sau animation extent giảm còn1144 và CTA.y0. Một lần `ensureVisible` dựa trên extent trung gian không đủ để nghiệm thu vị trí cuối.

Correction: chờ `pumpAndSettle` hoàn tất animation trước khi tính vị trí cuộn. Giữ nguyên oracle CTA.top≥23.9, bottom không bị IME che, hit-testable và draft giữ nguyên. Diagnostic sau settle/ensure: CTA.y82..152 trong viewport234. **Không sửa Onboarding production**; file vẫn byte-identical baseline. Không lặp lại SafeArea candidate đã thất bại19Oct.

- RED: `onboarding-diagnostic-red.result.json`, exit1, actual CTA.top0.
- GREEN: `onboarding-diagnostic-green.result.json`, exit0, cùng hành trình có thêm measurement tại final extent.
- Final proof: cả Onboarding-android/iOS trong `focused-clean` và `regression-clean` đều PASS, không exclude.

### D121-B02 — Navigation chữ lớn: giữ đủ5control, không ép5nhãn vào5ô quá hẹp

Ở320px/text2, nhãn dài không vừa ô56px và bị tách giữa từ. Deviation đã ghi vào ledger trước sửa. Component dùng measured label width và TextScaler thực: nếu chữ được phóng lớn và nhãn không vừa, hiển thị tên đầy đủ của tab đang chọn trên một dòng caption, bên dưới vẫn đủ5icon target. Cả5control giữ đầy đủ accessible name, selected state, tooltip và action. Không giảm font, không đổi shield asset, thứ tự, route, màu hoặc vị trí physical-bottom.

Default text giữ cách tính chiều cao/bố cục cũ. Large-text icon row dùng token52dp để không chiếm chiều cao thừa; target vẫn≥48dp. Chuyển tab không làm đổi chiều cao shell.

- Controlled counterfactual `captionMode=false` khôi phục lỗi: `nav-counterfactual-red`, exit1, text1PASS/text2FAIL bởi2dòng giữa từ. Mutation đã gỡ.
- Candidate đầu làm navigation quá cao: full regression lần đầu giữ nguyên5behavior failures và2golden diffs; không được dùng để PASS. Một correction về row height và default-size guard; affected suite104PASS.
- Final6nav tests: chữ1/2, đủ5targets/semantics/routes, caption cập nhật cho mọi tab tại320/360/390/430, không co font và không đổi shell bounds.

## 2. Nghiệm thu cuối

| Hạng mục | Kết quả và receipt |
|---|---|
| Tám stress families ×Android/iOS widget target | **16/16 PASS**; Onboarding, PetEdit, VetMap, Notifications, RescueExpanded, RescueSelected, ShelterChat, MyRequests |
| Adaptive stress | **10/10 PASS**: back, dialog, sheet, date, time ×2platform; cancel/value/semantics |
| Existing adaptive + navigation mới | **8+6 PASS**; tổng `focused-clean` **40PASS**, không skip |
| Full Flutter regression | **1525PASS**, **1existing conditional backend logout skip/NOT_RUN**, không exclusion; `regression-clean`, exit0 |
| Analyze | `flutter analyze --no-pub`, `analyze-clean` exit0, No issues found |
| Android debug build | `flutter build apk --debug --no-pub`, `build-clean` exit0 |
| Coverage | **16190/18264 lines =88.6443276%**; full suite, không filtered coverage |
| Node validator tests | **34PASS**, 0skip; `harness-final` exit0; positive và negative fixtures |
| Runtime harness audit | healthy,0findings; `harness-runtime` exit0 |
| Acceptance/provenance/cleanup | **PASS/PASS/PASS**, ba kết quả độc lập |

Existing skip: `mobile/test/features/auth/auth_logout_api_integration_test.dart` — `production logout revokes refresh and access tokens across sessions`; không tính là PASS và không phải bằng chứng backend trong Day121.

## 3. Visual và source provenance

**SELF_CHECK_NOT_INDEPENDENT**, không claim independent review. Đã xem16boards ở original resolution:58capture mới +4ảnh gốc so sánh2legacy Rescue trước/sau, không resize.58ảnh `verified-captures` byte-identical với bộ đã xem; metadata mới liên kết đúng source fingerprint và timestamp của `focused-clean`.

- **24Day121 goldens**:16stress +8adaptive dialog/sheet/date/time.
- Chỉ update thêm2legacy Rescue text2 goldens do navigation mới; **263goldens lịch sử ngoài Day121/2ngoại lệ giữ nguyên hash**.
- Nội dung ở mép viewport trong trạng thái đã cuộn vẫn cuộn tới được; không coi một frame đã cuộn là màn đầy đủ. CTA trọng yếu có geometry/action oracle. Material date summary vẫn có SDK ellipsis nhưng giá trị ngày đầy đủ đọc/sửa được trong input; không claim đã đổi native SDK header.
- Debug ribbon, QA destination sentinel, số0900000000 và các dữ liệu thú cưng/toạ độ là fixture. Không gọi API/model/imagegen/browser/Supabase, không đưa dữ liệu user thật vào evidence.

Source cuối **852inputs**, fingerprint:

`4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`

Delta so baseline20Oct: **22files =1production nav +7Dart tests +14goldens**. Không sửa Onboarding production, backend, API, router, flags, lockfile, SRS hoặc asset. Hai correction adaptive picker/Vet copy từ19Oct giữ nguyên. Baseline giữ612preimages và2355publication pins cũ; tất cả đã đối chiếu qua live file hoặc đúng preimage. Không dùng Git HEAD để đại diện dirty worktree.

APK debug:201491800bytes; SHA256:

`90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc`

## 4. Bằng chứng, cleanup và giới hạn

- [Validation acceptance](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/acceptance-validation.json>) / [provenance](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/provenance-validation.json>) / [cleanup](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/cleanup-validation.json>).
- [Visual review và ảnh](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/visual-review.json>); [before/after Rescue](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/review-boards/board-16.png>).
- [APK debug cuối](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk>).

Các child commands đã đóng, không còn scoped writer. Không thay setting/system permission/device/network; không tạo alias, giữ junction có sẵn. Giữ first failures: diagnostic đỏ, navigation mutation đỏ, full-regression-first và analyze-final2lintinfos trước sửa. Hai lint infos đã sửa; sau đó chạy lại focused/full/analyze với fingerprint cuối.

Không dependency/toolchain change nên không mở rộng backend/dependency/security audit; không claim CI, iOS compile, hardware/performance/complexity audit hoặc native accessibility đã chạy. JavaScript LSP không cài sẵn; dùng Node syntax check và34tests thực tế, không nâng global runtime để che lỗi công cụ.

## 5. Tiếp theo

Day121 không còn blocker trong scope đã chốt. Day122 vẫn **NOT_STARTED**; khi user mở Day122 phải xác minh publication seal/gate hiện hành, đọc entry scope Android native, không dùng widget proof ở đây thay cho native evidence.
