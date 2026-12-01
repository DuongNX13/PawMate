# Day116 — State execution checkpoint — BLOCKED / IN PROGRESS

## Checkpoint hiện hành —14/10/2026 —r8: product witness

Review availability update: reviewer `/root/day116_map_witness_review` được dispatch với `fork_turns=none`, cùng model, chỉ raw requirements/source/captures, budget18calls/8minutes. Agent lỗi `Your workspace is out of credits` trước khi tạo report; **independent review NOT_COMPLETED**, không có findings/signoff từ reviewer và không retry sang model khác. Các kết luận bên dưới là SELF_CHECK; kiểm tra lại source692 và31stable pins sau interruption vẫn khớp r8,production_delta0.

Day116 **BLOCKED**, Day117 **NOT_STARTED**. Ma trận hiện hành có **80/150 TESTED,63 REVIEW_REQUIRED,6 RECONCILIATION_REQUIRED,1 PRODUCT_DEFECT**;70 liên kết chưa đóng. D116-P01 thuộc ST15/P2-05 Rescue Map, không phải lỗi GPS/TalkBack hoặc build.

Test mới dùng production RescueMapScreen/provider, API/location/canvas doubles được khai báo, Be Vietnam Pro thật,320×568 và text1.0/1.3/2.0. Cả ba ca FAIL vì nút banner `rescue-map-location-retry` không hit-testable tại tâm; ảnh original và bounds cho thấy floating tools được đặt sau trong Stack che vùng chạm. Ởtext1, banner Retry=[252,147,300,195] và current-location=[256,150,304,198]; vùng overlap44×45dp. Ởtext1.3 Retry=[252,154.5,300,202.5], bị current-location che. Ởtext2 Retry=[252,192,300,240], tâm rơi trong nút layer ởtop210. Không suy ra toàn bộ recovery bị chết: nút current-location khác dùng cùng handler vẫn có thể hoạt động. Outcome sau Retry chưa được chạy vì reachability oracle đã đỏ.

Product witness source giữ active để không giấu regression; không skip mới hoặc đổi expected. Lượt đầu compile thiếu import rescueApiProvider là TEST_DEFECT đã sửa đúng import từ production, không tính làm behavioral RED. Lượt import-fixed và lượt diagnostic-capture đều ghi3FAIL; diagnostic chỉ thêm capture/bounds trước assertion, không correction production và không thử lấy xanh. Đã xem cả ba PNG final ở original resolution. Header/filter overlap ởtext2 là quan sát bổ sung, chưa thành defect riêng khi chưa có glyph/bounds oracle đủ.

Source hiện692 files, fingerprint `eec6b6215746bb82a044aa4587a3e99099f39272147f818d5eb7fa78dd3dcdd8`: toàn bộ691 inputs r7 unchanged, thêm1 test file; production0/external0. Analyze cuối exit0. **Không claim full suite source r8 PASS**: focused product witness đỏ nên không chạy full để tạo xanh giả. Full980PASS+1existing backend skip là kết quả r7 trước khi thêm witness; coverage r7=86.74%. Build/dependency audit không chạy lại vì production/lock/build inputs không đổi; LSP TypeScript unavailable. Acceptance **BLOCKED**; provenance/cleanup PASS riêng, không thay verdict app. Validator bảo toàn failed evidence có9positive/negative tests PASS, không phải9 product cases PASS.

Evidence: [Acceptance r8](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/product-defect-r8/acceptance-validation.json>), [Matrix r8](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/product-defect-r8/state-application-matrix.json>), [Defect D116-P01](<D:/My Playground/PawMate/docs/qa/day116/D116_P01_MAP_LOCATION_RETRY_OCCLUSION.md>), [Structured failed run](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/map-location-r8-first-failure-capture.stdout.log>).

Day116 test lane không cho sửa production. Cần deviation hẹp trước khi sửa layout nút map; không tự mở Day117. H05/H12/H16 vẫn STOPPED. Không reset retry/correction budget. Independent review cho witness đang pending tại thời điểm viết đoạn này; chưa claim signoff toàn Day. Retrospective: dùng actual hit-test và kết quả, không chỉ existence/48dp size; rule hiện hành đã yêu cầu reachability, không thêm rule toàn cục.

## Snapshot r7 —14/10/2026 —historical accepted Retry subset

R7 bổ sung ST01/P2-01 offline và ST02/P2-01 server503: six distinct executions tại320/text1/1.3/2, actual Retry→APIcount2→giữ query→render LuLu, không dữ liệu giả trước recovery; nav rect trước/sau bằng nhau. Suite12PASS, full980PASS+1existing skip, analyze0;10NodevalidatorPASS, coverage15,690/18,089=86.74%. Matrix80TESTED/64REVIEW/6RECONCILIATION, acceptance PARTIAL. Source691 fp`4fc9e504edc3b6b556da57d243feb886abe88d7d85e3534f77e9652932a08931`,11test/support deltas versus entry. Six final Retry PNGs original-viewed; scrolled checkpoints, không whole-screen/TalkBack/live-network claim.

ST03/P2-01 pending skeleton text2 tái diễn sau một correction trong full suite: full982PASS/1FAIL/1skip ở cả hai lượt r7. Nhánh dừng, final source archive `first-failure/rescue-home-r7-skeleton-recurring-final.dart`; r7 active source chỉ giữ Retry, không credit loading row, không skip test cũ. Sai FilledButton locator sửa thành actual PawMateButton trước đó có RED/GREEN riêng. Validator inventory15 (không16) được sửa theo raw testStart; khi rút nhánh loading, final12=6old+6new. Nav ởtext1.3 có ảnh Rescue ellipsis cần glyph/semantic verification; text2 wrap không tự coi clipping, nhận định Day114 clipping trước đã được bác bỏ bằng real-font metrics. Frozen navigation không đổi.

## Snapshot r6 — lịch sử14/10/2026, superseded về tiến độ

### Nội dung r6 được giữ nguyên

Day116 **PARTIAL / IN PROGRESS**, Day117 **NOT_STARTED**. Ma trận mới: **78/150 TESTED,66 REVIEW_REQUIRED,6 RECONCILIATION_REQUIRED**;72 liên kết còn chưa đóng. R6 bổ sung hai owning-surface proofs ST02/P1-03 Đăng ký và ST02/P1-04 OTP, không tính nhánh Save Reminder r5 vào tiến độ.

Đăng ký tại320×568/text2: lỗi NET_001 giữ email/password; không nhập lại, actual submit gọi API lần2, giữ email/phone và điều hướng đúng diagnostic OTP target/registration ID. OTP tại320×568/text2: NET_001 từ resend, actual retry gọi lần2, hiển thị success/cooldown, xóa lỗi sau160ms animation, vẫn ở OTP. Declared API doubles, không phải live authentication/email/backend.21 focused cases có testStart/testDone/suite ID riêng đều PASS; cả hai ảnh lỗi cuối đã xem original resolution. Đây là scrolled checkpoints, không claim whole-screen/all-scale visual PASS. Đích Đăng ký trong test là diagnostic route fixture, không phải production OTP.

Source cuối full Flutter **974 PASS +1 skip backend có sẵn**, analyze exit0; coverage15,690/18,089=86.74%;8 validator fixtures PASS, có positive và negative thiếu outcome/count/destination/cooldown/completion/suite. Publisher r6 exit0. Provenance và cleanup validation PASS riêng, **không thay thế acceptance PARTIAL**.691 source files, fingerprint `9cb3d4543b023730ea0ef29c50d1f2addcca56c019cdc6d0500a980c31534bd0`;10 test/support deltas so với entry, production0/external0. Không thay gate lịch sử, SRS, assets, flags, navigation hoặc lockfile.

R5 giữ đầy đủ focused13PASS nhưng full976-case run exit1: initial Save không hit-testable ởtext2, cùng failure class tái diễn sau correction. Recipe được archive tại `first-failure/reminder-save-r5-final-recurring.dart`, active Reminder file khôi phục **byte-identical r4 preimage SHA120679a63324769d7df2babadcdbcfbb81d5cd8acac2676dae577ff7d2386b1b**. R5 không publish và không credit ST11/ST12/P114. H05 và H12 STOPPED; không reset correction budget. Đây là harness failures, chưa có product defect kết luận từ các lỗi này.

R6 giữ first failures: OTP assertion đọc outgoing AnimatedSwitcher trước khi160ms kết thúc (đã chờ completion bằng fake-clock pump); full run có RenderFlex overflow tại **diagnostic OTP target fixture**, đã wrap fixture bằng SingleChildScrollView, không sửa production. RED/GREEN `auth-retry-r6`→`auth-retry-r6-animation-fixed`; full RED `full-application-r6`→GREEN `full-application-r6-target-fixed`, raw source preimages trong first-failure. LSP JS/TS chưa cài; không nâng runtime để xử lý, Node validation/tests và Flutter analyze được dùng, không claim LSP PASS.

Evidence hiện hành: [Matrix r6](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r6/state-application-matrix.json>), [Acceptance r6](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r6/acceptance-validation.json>), [Provenance](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r6/provenance-validation.json>), [Cleanup](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r6/cleanup-validation.json>), [Structured auth execution](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/auth-retry-r6-target-fixed.stdout.log>).

Next: source-based review66 remaining owners, ưu tiên Rescue loading/error/manual location. Sáu applicability conflicts chưa tự chuyển N/A hoặc chỉnh SRS. ST22 CTA và Reminder Save recovery còn thiếu bằng chứng. SELF_CHECK, không có independent/native/TalkBack/live-network signoff. Retrospective: diagnostic destination fixtures phải scroll được ởtext2; đã fix vào fixture và giữ counterfactual red/green, không thêm global rule.

## Snapshot r4 — lịch sử14/10/2026, superseded về tiến độ

Day116 vẫn **PARTIAL / IN PROGRESS**, không mở Day117. Ma trận r4 có **150 liên kết:76 TESTED,68 REVIEW_REQUIRED,6 RECONCILIATION_REQUIRED**. Đây là tiến độ từ38→65→73→76, không phải76 màn hình hoặc76 state riêng biệt. Các JSON r1/r2/r3 và first failures giữ nguyên.

Kết quả mới: auth-route sweep15PASS với28 families/30 locations và `returnTo` được kiểm tra từng location; owner recovery35PASS; full Flutter **974PASS +1 skip có sẵn**, analyze exit0, coverage15,690/18,089=86.74%. Validator/publisher r3:15PASS; r4:16PASS, gồm positive fixtures và negative cases thiếu thao tác, outcome, scale, completion, sai suite, skip/failure. Không suy ra owner coverage từ tổng974.

Proof mới gồm25 guarded families ban đầu và3 family thiếu (Rescue Map, Health Hub, Notification Preferences), actual Retry Vet Detail/Adoption Request/Shelter Chat/Adoption Discovery, Save Pet Edit/Privacy; r4 thêm Retry Reminder Calendar và Notification Center ở320×568/text1.0/1.3/2.0, cùng Privacy failure→giữ draft→Save lại không nhập lại→giá trị tại service boundary và success copy. API/store doubles được khai báo; đây không phải live network/persistence proof.

Sáu ảnh Retry mới đã xem ở original resolution. Chúng là **scrolled checkpoints**: một số heading nằm phía trên viewport vì đã cuộn tới CTA, không claim full-page visual PASS hoặc gọi đó là clipping product. R4 dùng JSON reporter: mỗi testStart nối testDone thành công theo test/suite ID; expanded reporter chạy song song bỏ sót tên một số test nên không dùng làm oracle cá thể. Capture JSON/semantics/PNG cùng run; ảnh reference cũ chỉ reuse qua unchanged production và exact named-test body equivalence, giữ preimage source cũ.

Source hiện691 files, fingerprint `08a87d406f89234dc9f500c6239d9005977e4ffa2760e429268888e5adacbf1c`. So với entry Day115 chỉ8 test/support deltas:4 của r1; auth route test; Notification Center test; Reminder Calendar test; Privacy test. Không đổi production/backend/router/API/flags/lock/assets/navigation/gate lịch sử. Test mới và assertion bổ sung được chạy trên source cuối. Production APK không build lại vì production inputs không đổi.

Nghiệm thu thực trả PARTIAL:74 liên kết chưa đóng gồm68 chưa đủ proof và6 applicability conflicts bên dưới. Nhánh ST22/H05 đã hết correction, **không mở lại** trong lượt này. Hai CTA success vẫn chưa có destination proof. Chưa phát hiện product defect mới; không chuyển compile/parser failure thành bug production hoặc PASS.

Evidence r4: [Matrix](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r4/state-application-matrix.json>), [Acceptance](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r4/acceptance-validation.json>), [Source](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r4/source-final.json>), [Structured owner run](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/owner-recovery-r4-events.stdout.log>).

Next: rà68 owner obligations bằng source/actual case; tập trung Rescue loading/error/manual-location và form Save failure/success. Sáu binding SRS chỉ được disposition bằng source/flow evidence, không tự sửa workbook hoặc dựng API/map giả. Không retry nhánh H05 đã STOPPED. SELF_CHECK; không có independent signoff/native/TalkBack/live-map claim. Retrospective: dùng structured testStart/testDone cho proof cá thể thay vì text reporter chạy song song; đã đặt vào publisher và negative fixtures, không thêm rule toàn cục trùng lặp.

## Snapshot r1 — lịch sử13/10/2026, superseded về tiến độ

Ngày13/10/2026. Đây là lane TEST của Stage F, không phải release approval. Day115 PASS và18 publication pins được kiểm tra trước entry. Day117 chưa mở; không sửa production.

## Kết quả đã xác nhận

| Kiểm chứng | Kết quả |
|---|---|
| Reference28 states +8 Rescue flag-off |36/36 được thực thi,232 focused tests PASS, exit0|
| Owner recovery bổ sung |18 PASS, exit0; Pet List ST01..04 và Health ST01..02 tại320×568/text1.0/1.3/2.0|
| Full Flutter tests +coverage |968 PASS,1 skip có sẵn, exit0|
| Flutter analyze |No issues found, exit0|
| Validator fixtures |17 PASS, exit0; có positive và negative cases|
| Line coverage |15,684/18,089 =86.70%|
| Provenance / cleanup |PASS riêng; không thay production hoặc tạo tài nguyên cloud/native|

Skip nguyên văn: `Requires the local PawMate backend and seeded mobile E2E account.` Không tính skip là PASS.50 reference PNGs +18 owner PNGs cuối có metadata/test identity và semantic checkpoints.33 reference PNGs đã được xem trực tiếp;50 PNGs cuối byte-identical với lượt reference trước. Không tự coi những viewport chưa review là visual PASS.

## Vì sao chưa đóng Day116

36/36 ở trên chỉ là **reference execution**, không thay cho toàn bộ owning-surface coverage. Ma trận ứng dụng giữ nguyên liên kết SRS và thêm owner thực tế có proof:150 state–family rows,38 TESTED,106 REVIEW_REQUIRED và6 RECONCILIATION_REQUIRED. Validator nghiệm thu thực đã trả PARTIAL, không phải PASS.

Sáu liên kết cần disposition:

- ST01/02/03 → P1-01: Onboarding đang khôi phục draft bằng SharedPreferences cục bộ; không dựng một API/offline/loading-skeleton giả để đáp ứng binding.
- ST23 → P2-13: Health Hub dùng knowledge bundled; không có map service trên owner này.
- ST24 → P2-14: Notification Preferences là form cài đặt, không phải Notification Center rỗng.
- UX27 → P2-15: Privacy Defaults là form cài đặt, không phải danh sách review rỗng.

Đây là những **xung đột applicability cần đối chiếu SRS/flow**, chưa tự đổi SRS, không phải sáu bug production đã được chứng minh.106 liên kết còn lại cần đọc source/test cụ thể và gắn proof hoặc disposition; không suy ra PASS từ968 test.

Proof bổ sung cho hai CTA success của ST22 (`Về bài đăng`, `Xem danh sách`) chưa đạt. Lượt test mới bị compile error thiếu provider import, correction không giải quyết được; đã dừng nhánh, giữ source/log đầu tiên trong `first-failure`, rút file mới khỏi active suite. Không sửa production, không tính hai CTA này là dead button nhưng cũng không claim đã nghiệm thu action. Cần nối proof trên test owner hiện có dựa trên import/provider thật, không mở vòng driver/framework mới.

## Harness đã sửa, giữ lịch sử failure

1. ST04 Pet List: URI nền không đổi khi `context.push`; oracle sửa sang màn đích thực và back stack. First run15PASS/3FAIL, corrected18PASS.
2. Full-suite ST01/02 Health text2: ListView chưa dựng state ngoài initial viewport. Test sửa để cuộn tới error/retry/empty, không giảm text scale hoặc nới assertion. First full966PASS/2FAIL/1skip; corrected968PASS/1skip. Không gọi đây là fix production.
3. Capture helper: await font/local image decode; foreground overlay và semantic root qua rootPipelineOwner. Compile error nullable trong helper được giữ; sau correction analyze sạch và fresh capture PASS.
4. ST22 supplementary branch: failure source được archive nguyên byte; nhánh chưa hoàn tất, không retry vượt giới hạn correction.

Chi tiết trong `DAY116_DEFECT_LEDGER.md`. Các failure lịch sử không bị xóa hoặc relabel.

## Source, rollback và giới hạn

Baseline là689 input files và dirty-content fingerprint Day115, không dùng HEAD thay nội dung worktree. Chỉ4 test/support source deltas: hai capture redirect, helper Day116 mới và18 owner tests mới. Production/backend/router/API/flags/lock/assets/frozen navigation cùng các gate lịch sử không đổi. Ledger/roadmap hiện hành thay đổi additive; phiên bản đã seal của Day115 được kiểm chứng từ exact preimages.

Navigation wrap hai dòng ở text200% là behavior đã được glyph/bounds kiểm chứng tại Day114, không mở lại false-positive clipping chỉ từ ảnh. Không sửa màu/icon/geometry cụm năm tab. Test doubles cho API/network/location/time và simulated IME được khai báo; không claim Android/iOS/TalkBack/system permission/live tiles. Chỉ SELF_CHECK, không có independent signoff. Production APK không build lại vì production inputs byte-identical; không claim một native launch mới. LSP JavaScript thiếu server, không cài dependency; Node execution và17 tests là proof thực cho scripts, không phải LSP proof.

## Checkpoint tiếp theo

Tiếp tục Day116 trên ma trận112 liên kết chưa disposition; ưu tiên API error/loading/retry ở Vet, Rescue, Reminder và Notifications. Bổ sung action proof ST22 dựa trên owner test có sẵn, bảo toàn failure và correction limit. Chỉ tạo exit gate PASS sau khi closure validator thực chấp nhận, provenance/cleanup vẫn hợp lệ; chưa mở Day117.

Evidence: `output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/`. `reference-execution-validation.json` PASS không phải `acceptance-validation.json` PASS; acceptance hiện PARTIAL. Artifacts không upload.

Retrospective: đã có rule phân biệt execution/reference và full-owner proof; đặt guard vào closure validator thay vì thêm rule toàn cục trùng lặp. Không cập nhật memory.
