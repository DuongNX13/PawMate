# Day 116 — Kế hoạch hoàn tất kiểm thử contextual state và recovery

Ngày lập: 14/10/2026. Trạng thái: **APPROVED / EXECUTING** theo yêu cầu `thực thi` ngày14/10/2026. Baseline và deviation được ghi trước product correction tại closure-20261014-r9. Đây là kế hoạch tiếp nối r8; gate lịch sử giữ nguyên. Không yêu cầu duyệt lại từng bước local thuộc phạm vi đã chốt.

## 1. Kết quả cần đạt và baseline đã xác minh

Day116 PASS khi toàn bộ nghĩa vụ kiểm thử áp dụng đã có kết quả đạt, không còn lỗi sản phẩm/blocker kiểm thử trong phạm vi, và acceptance/provenance/cleanup đều đạt. Sau đó mới đủ điều kiện mở Day117 FIX/RETEST/Gate S0 theo roadmap; kế hoạch này không tự triển khai Day117.

Baseline đã kiểm tra trực tiếp:

- Gate `D116-PROGRESS-20261014-R8.json`: BLOCKED; Day117 chưa bắt đầu.
- Source692, fingerprint `eec6b6215746bb82a044aa4587a3e99099f39272147f818d5eb7fa78dd3dcdd8`; 13 pin của hồ sơ xuất bản r8 khớp live. Hai SRS v1.2 khớp hash của bản trích xuất nguồn.
- 150 liên kết state/owner: **80 TESTED + 63 REVIEW_REQUIRED + 6 RECONCILIATION_REQUIRED + 1 PRODUCT_DEFECT**. Còn70 liên kết cần xử lý; đây không phải70 lỗi sản phẩm.
- 36 reference states đã có execution; chúng không thay thế proof của từng owner.
- D116-P01: Retry trên banner quyền vị trí của Rescue Map bị floating tools che ở320×568/text1/1.3/2;3FAIL có hình, bounds và hit-test. Full suite trên source r8 chưa chạy. Full980PASS+1skip thuộc r7 và chỉ được tái sử dụng có điều kiện.
- Ba nhánh harness H05/H12/H16 đã STOPPED sau lỗi lặp lại. Independent review r8 chưa có report vì hết credits; trạng thái này là lịch sử, không suy diễn tài nguyên hiện tại và không coi là signoff.

Nguồn: [Gate r8](<D:/My Playground/PawMate/docs/management/gates/D116-PROGRESS-20261014-R8.json>), [Entry contract](<D:/My Playground/PawMate/docs/qa/day116/DAY116_ENTRY_CONTRACT.md>), [Ma trận150](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/product-defect-r8/state-application-matrix.json>), [Lỗi D116-P01](<D:/My Playground/PawMate/docs/qa/day116/D116_P01_MAP_LOCATION_RETRY_OCCLUSION.md>).

## 2. Vì sao chưa đóng được và quyết định thực thi

Có ba nguyên nhân riêng:

1. **Vòng phụ thuộc TEST/FIX:** Day116 cấm production writes nhưng yêu cầu zero dead CTA; Day117 chịu trách nhiệm sửa lỗi nhưng chỉ vào sau Day116. Theo yêu cầu chỉ chuyển Day khi PASS, cần một deviation sửa lỗi hẹp ngay trong Day116. Không chuyển một test FAIL thành PASS để phá vòng này.
2. **Thiếu proof theo owner:** test tổng hoặc ảnh reference không chứng minh mọi nơi dùng state. Phải gắn từng dòng matrix với trigger, hành động và kết quả thực sự.
3. **Harness và mapping chưa khép kín:** ba recipe STOPPED, sáu mapping SRS không phù hợp source, và validator closure còn hard-code `production_delta=0`. Chỉ sửa UI mà không giải quyết các điểm này vẫn không thể đóng gate.

Đề xuất khi thực thi: ghi `Day116-deviation — bounded recovery closure`. Production allowlist ban đầu chỉ có `mobile/lib/features/rescue/presentation/rescue_map_screen.dart` cho D116-P01; test, harness, ảnh và tài liệu Day116 được sửa tương ứng. Giữ nguyên navigation/shield, routes, flags, API, backend, assets, lockfile và toolchain. Không đổi SRS workbook hoặc gate lịch sử.

Thay đổi acceptance validator phải kiểm tra **đúng diff được phép + hash trước/sau + test RED/GREEN**, thay cho điều kiện production delta luôn bằng0. Vẫn từ chối mọi thay đổi ngoài allowlist. Đây là xử lý phạm vi deviation, không nới chất lượng nghiệm thu.

Nếu phát hiện lỗi sản phẩm mới ngoài D116-P01: giữ reproduction và kiểm tra phạm vi trước khi sửa; ghi rõ file, hành vi, regression và rollback trong deviation bổ sung. Không mở rộng thành redesign cả màn hoặc sửa business logic theo suy đoán.

## 3. W0 — Khóa phần việc và bộ nguồn cuối (20 phút)

1. Tạo evidence root mới dưới `output-evidence/ui-v033-v034-runtime/day-116/closure-<timestamp>`; pin r8 làm predecessor, không ghi tiếp vào manifest đã đóng.
2. Lưu HEAD, dirty inventory/content hashes, source692, lockfile, SRS, gate Day115 và exact dirty preimage của file sẽ sửa. Rollback dùng preimage thực tế, không dùng HEAD thay worktree bẩn.
3. Xuất backlog từ ma trận150 theo khóa `state_id/family_id/phase`; gán cả70 dòng còn mở vào W1/W2/G1..G5. Giữ thêm nghĩa vụ C03/C04/C05 dù không tương ứng một dòng pending mới.
4. Chốt trạng thái terminal: `TESTED` chỉ khi behavioral proof PASS; `NOT_APPLICABLE_VERIFIED` phải có disposition đúng nguồn. Giữ cả150 dòng; không xóa row để tăng tỷ lệ.

Đầu ra: baseline, deviation, backlog và bảng source-equivalence. PASS W0 khi không bỏ sót/trùng70 dòng, mọi file dự kiến sửa có rollback và artifact trước đó kiểm chứng được.

## 4. W1 — Xử lý sáu mapping cần đối chiếu (40 phút)

| Binding | Dữ kiện hiện có | Cách đóng đề xuất |
|---|---|---|
|ST-01/P1-01|Onboarding khôi phục draft bằng SharedPreferences|Đối chiếu SRS screen spec/router với State_Coverage; không tạo request mạng giả để dựng offline. Nếu thực sự local-only, giữ row và lập NOT_APPLICABLE_VERIFIED cho state mạng; test local restore/failure thành proof riêng, không tráo nghĩa ST-01.|
|ST-02/P1-01|Không có request server trong restore|Cùng nguyên tắc; chứng minh không có network boundary và draft còn an toàn, không đổi tên lỗi local thành network retry.|
|ST-03/P1-01|Local restore bất đồng bộ khác API skeleton|Đọc yêu cầu loading cụ thể trước quyết định; local-only chưa tự chứng minh skeleton không cần. Nếu yêu cầu có skeleton thì đây là gap phải xử lý, không tự N/A.|
|ST-23/P2-13|Health Hub dùng bài viết bundled, không có map provider|Chứng minh owner/route và screen spec; nếu mapping lỗi, disposition N/A cho map trên owner này. Các nghĩa vụ offline/loading khác của P2-13 phải xét riêng.|
|ST-24/P2-14|Notification Preferences là form cài đặt, khác Notification Center|Chứng minh nơi sở hữu empty notification; giữ nguyên binding nguồn và liên kết correction đề xuất, không lấy test Notification Center làm PASS cho Preferences.|
|UX-27/P2-15|Privacy Defaults là form, không phải danh sách phụ|Đối chiếu nội dung screen/route; disposition theo boundary thật, vẫn kiểm tra load/save/privacy riêng.|

Mỗi disposition phải có trích đoạn SRS, route/source, lý do, bằng chứng đọc/chạy và người chịu trách nhiệm quyết định. Chỉ dùng code hiện tại không đủ để phủ nhận requirement. Nếu nguồn mâu thuẫn chưa phân giải được, giữ unresolved và gom thành một gói quyết định sản phẩm; không tự sửa SRS hoặc mặc định sáu dòng đều N/A.

Đầu ra: applicability-dispositions có đủ6ID. Nếu cả sáu cuối cùng được xác minh N/A, denominator sẽ là144 applicable PASS +6 disposition; chỉ công bố con số này sau xác minh. Các conflict mới phát hiện trong63 dòng vẫn phải hiện rõ, không giảm mẫu số150.

## 5. W2 — Sửa D116-P01 và đo được kết quả (45–75 phút)

Binding duy nhất của lỗi hiện tại: **ST-15/P2-05**; thuộc dòng PRODUCT_DEFECT ngoài63 dòng REVIEW_REQUIRED.

1. Giữ3FAIL r8 làm RED cùng source/hash. Xác nhận source sản phẩm vẫn đúng bản gây lỗi trước khi sửa.
2. Đổi bố trí overlay để banner và tools dùng vùng riêng theo chiều cao nội dung. Có thể bỏ nút vị trí trùng khi banner đã có Retry, nhưng nút layer vẫn phải reachable. Không chữa bằng một số `top` lớn hơn chỉ đúng ở font1.
3. Khi banner biến mất, map controls hoạt động và bố cục bình thường giữ nguyên. Khảo sát4 loại fallback đang dùng cùng banner: permission denied, service off, timeout, error.
4. GREEN phải tap đúng Retry trên banner: location calls1→2, API calls1→2, query nhận10.7769/106.7009 và sort distance, provider ready, danh sách public còn3case, banner hết; control có vùng chạm≥48dp và không bị che.
5. Chạy tại320×568/text1/1.3/2; lưu ảnh gốc, bounds và semantics trước/sau. Bổ sung map normal-state và layer action ở390×844, cùng một tình huống safe-area để phát hiện regression trực tiếp. Không nhân thành toàn bộ cross-platform Stage G.
6. Chú ý test chẩn đoán hiện dùng `getRect(currentLocation)`: nếu thiết kế bỏ nút trùng, sửa chỗ ghi diagnostics cho phép nút vắng mặt; giữ nguyên oracle Retry thật, không bỏ hit-test assertion.

Đầu ra: diff một file production, RED/GREEN, ảnh và expected/actual. Chỉ đóng D116-P01 khi hành vi sau tap đạt; ảnh đẹp hoặc analyze sạch chưa đủ.

## 6. W3 — Thay ba recipe bị kẹt bằng proof có kiểm soát (45–60 phút)

Lịch sử H05/H12/H16 tiếp tục là STOPPED. Kế hoạch thực thi đề xuất một lượt thay thế có mục tiêu cho mỗi nghĩa vụ bên dưới; gắn `supersedes` và căn cứ kỹ thuật. Không đổi tên run rồi chạy lại recipe cũ.

| Nhánh | Bằng chứng cần bổ sung | Phương pháp thay thế |
|---|---|---|
|H05 / C03 — success CTA|Hai CTA success còn thiếu và ST22/P2-04 phải tới đúng nơi, trạng thái cập nhật nhất quán|Đọc import/provider từ test status hiện có; phân tích và compile trước. Dùng production router/screens, tap CTA, kiểm tra destination và state theo cùng caseId; không dùng `find.text` tại success toast làm outcome.|
|H12 / C04 — Reminder save|ST11/ST12/P1-14, draft được giữ và save/retry hoàn tất ởtext2|Đo scrollable, keyboard inset và CTA bounds. Cuộn đúng scroll view tới nút rồi hit-test trước tap; dùng repository spy cho failure→retry→stored record. Xác định rõ lỗi lazy viewport hay lỗi sản phẩm trước correction.|
|H16 — Rescue skeleton|ST03/P2-01, loading có thể thấy và kết thúc đúng|Giữ Future bằng Completer, pump hữu hạn tới trạng thái loading; cuộn vùng thật để build lazy child. Không `pumpAndSettle` khi đang cố giữ pending. Hoàn tất Future, kiểm tra skeleton biến mất và dữ liệu hiện.|

Mỗi nhánh: tối đa một correction có nguyên nhân/bằng chứng sau preflight. Trước full suite chạy focused rồi affected suite với fonts/binding/viewport được teardown độc lập. Nếu lỗi vẫn tái diễn, dừng nhánh đó, giữ failure và chỉ rõ oracle nào chưa có; tiếp tục các nhóm độc lập còn lại. Không hạ quality bar, skip test mới hoặc reset budget cũ.

Đầu ra: evidence mới thay thế nghĩa vụ bị thiếu; lịch sử không bị đổi thành PASS. Validator chỉ cho đóng unresolved_harness_branches khi replacement proof thật sự thỏa nghĩa vụ và tương thích full suite.

## 7. W4 — Đóng63 liên kết thiếu proof theo5 nhóm (180–300 phút)

Thứ tự chạy: **G3 → G4 → G5 → G1 → G2**, ưu tiên lưu dữ liệu và thao tác dễ bị che. H05/H12/H16 đã xử lý ởW3 được ghi nhận trong nhóm tương ứng, không tính hai lần.

| Nhóm | Số dòng hiện tại | Oracle bắt buộc |
|---|---:|---|
|G1 Network/error/loading|18|Trigger đúng owner; offline/503 được phân biệt khi requirement cần; tap Retry tạo request mới đúng query; loading→data; back/retry không loop hoặc làm mất input.|
|G2 Empty/filter/collection|12|CTA tới đúng màn tạo/khám phá; clear filter đổi query và bỏ item/action cũ; danh sách rỗng không còn load-more; không dùng một empty reference cho mọi owner.|
|G3 Save/draft/media|18|Submit thành công có stored-result qua repository boundary; failure giữ draft/media/key, retry không tạo bản ghi trùng; remove/retry media đúng object; cancel giữ hành vi đã định. Backend persistence thật nằm ngoài claim widget.|
|G4 Permission/map fallback|7|Public list hoặc manual fallback dùng được; Retry chuyển trạng thái đúng; map lỗi có list/retry reachable và selection/CTA an toàn. D116-P01 là dòng riêng ngoài7 này.|
|G5 Comments/adoption/status/detail|8|Send failure giữ draft; retry đúng payload/key; empty request đưa tới discovery; status updated hiển thị ở các owner liên quan; not-found back an toàn, không auto-retry loop.|

Quy trình mỗi owner: đọc requirement/screen → xác định route/boundary → chọn existing test nếu đúng oracle → bổ sung phần thiếu → chạy với named test identity → thực hiện CTA → kiểm chứng kết quả → capture → mới chuyển row sang TESTED. Không coi bộ980test xanh là63proof mới.

Dùng production widget/router, doubles khai báo rõ cho API/location/time/media. Với states ST, kiểm tra font1/1.3/2 theo SRS; dùng320×568 cho stress và composition chuẩn khi cần. Với form kiểm tra simulated IME, trường lỗi, feedback tiếng Việt, draft và scroll. Kiểm tra focus/semantics/liveRegion, reduced motion theo control có animation, contrast/tokens và biểu đạt không chỉ màu. Native TalkBack, system permission, iOS và live map tiles để đúng lane Stage G.

Tái sử dụng evidence của80dòng đã TESTED chỉ khi source/runtime/dependency tương đương. Dòng bị ảnh hưởng bởi map fix/shared test helper phải chạy lại; ảnh/historical source pins được giữ bằng snapshot, không sửa hash cũ để khớp file mới.

### Danh sách63 binding — đúng inventory r8

- G1 (18): ST-01/P2-03, ST-01/P2-06, ST-01/P2-08, ST-01/P2-11, ST-01/P2-13; ST-02/P1-02, ST-02/P1-08, ST-02/P1-09, ST-02/P2-03, ST-02/P2-04, ST-02/P2-05, ST-02/P2-06, ST-02/P2-08, ST-02/P2-13; ST-03/P1-07, ST-03/P2-01, ST-03/P2-09, ST-03/P2-13.
- G2 (12): ST-04/P1-06, ST-04/P1-07; ST-05/P2-05; ST-06/P1-08; ST-24/P1-14, ST-24/P1-16, ST-24/P2-16; UX-27/P1-10, UX-27/DT-03; UX-28/P1-08, UX-28/P2-08, UX-28/DT-10.
- G3 (18): ST-11/P1-13, ST-11/P1-14, ST-11/P1-16, ST-11/P2-07, ST-11/P2-16; ST-12/P1-06, ST-12/P1-11, ST-12/P1-13, ST-12/P1-14, ST-12/P1-16, ST-12/P2-07, ST-12/P2-16; ST-13/P2-02; ST-16/P1-06, ST-16/P2-02, ST-16/P2-03, ST-16/P2-06, ST-16/P2-08.
- G4 (7): ST-15/P1-07, ST-15/P1-09, ST-15/P1-13, ST-15/P2-01, ST-15/P2-02; ST-23/P1-10, ST-23/P2-05.
- G5 (8): ST-18/P2-04, ST-18/P2-08; ST-19/P2-10; ST-20/P2-09, ST-20/P2-10; ST-22/P2-04; UX-25/DT-07, UX-25/P2-14.

## 8. W5 — Đóng visual gap C05 và đối soát bộ nghĩa vụ (30–45 phút)

- C05: đo glyph/layout/semantics của nhãn Rescue ởtext1.3 trên actual Rescue Home. Dùng bài học Day114: PNG nhìn giống cắt chữ chưa đủ; cần RenderParagraph/line metrics và bounds. Nếu không lỗi, lưu bằng chứng loại bỏ; nếu lỗi thật thuộc navigation đã khóa, ghi deviation riêng trước sửa, không âm thầm đổi nav.
- Đối soát150identity với SRS/raw mapping: mỗi row có verdict, reason, source hash, named executed test, command/exit, screenshot/semantics và outcome tương ứng. Một test parameterized được dùng nhiều row khi từng owner/assertion có execution riêng và trace rõ.
- 36reference states gồm8flag-off phải đúng source cuối hoặc có equivalence đủ căn cứ; flag-off có zero API/location, safe fallback và không stale/private content.
- Ghi riêng C03 success CTA, C04 Reminder save, C05 nav; tổng số row đủ không tự đóng ba gap này.

## 9. W6 — Regression, validator và nghiệm thu (45–60 phút)

Chạy focused theo nhóm trongW2–W4; chỉ chạy full sau khi nguồn đã ổn định và focused/affected đều qua. Từ mobile root:

```text
flutter analyze
flutter test --coverage --reporter json
flutter build apk --debug --no-pub
```

Chạy Node validator tests hiện có và phần deviation/acceptance mới. Lưu stdout/stderr/exit riêng, testStart/testDone theoID, phiên bản runtime, source/build fingerprint. Không chạy lại backend, dependency upgrade hoặc cloud khi không có thay đổi liên quan. Một skip backend có sẵn ghi đúng tên/lý do; không thêm skip hoặc tính skip thànhPASS. Full suite cuối phải chứa witness D116-P01 và replacement tests đã được chấp nhận; số980 không phải expected count cố định.

Hai kết quả độc lập:

1. **Acceptance:**36reference đủ;150row được phân giải; tất cả applicable outcomesPASS; zero defect/dead CTA/data loss/recovery loop; C03/C04/C05 và nghĩa vụ ba nhánh được đóng bằng proof; analyze/full/build đều đạt trên nguồn cuối.
2. **Provenance/cleanup:**diff nằm trong deviation allowlist, protected hashes không đổi, source-equivalence có căn cứ, artifacts ổn định sau writer kết thúc, hash/bytes đúng, không tài nguyên local hoặc fixture bị bỏ lại.

Negative fixtures bắt buộc của validator: thiếu/trùng row, TESTED nhưng executionFAIL, screenshot không cùng case/source, stale evidence sau production fix, N/A chỉ có lời giải thích không có nguồn, unauthorized production diff, thiếu outcome CTA, full-suite nonzero. Có positive fixture hợp lệ; không để mọi input đều bị từ chối rồi coi validator đúng.

Entry contract hiện cho SELF_CHECK, không bắt buộc independent signoff. Vì vậy không đợi model khác chỉ để đóng lane này; ghi rõ giới hạn. Nếu sau đó có review độc lập được yêu cầu, chạy lane riêng với raw artifacts và context mới; không chuyển SELF_CHECK thành independent.

Đầu ra dự kiến: `DAY116_CLOSURE_REPORT_<run>.md`, final150matrix,36reference manifest, applicability dispositions, defect/replacement ledger, acceptance/provenance/cleanup JSON, `D116-EXIT-<date>.json`, publication seal và checkpoint. Cập nhật ledger/roadmap sau khi xác minh gate; lịch sử r1–r8 nguyên vẹn.

## 10. Điều kiện dừng và cách tránh lặp vòng

- Đây là kế hoạch chưa chạy; không có PASS mới trong lượt lập kế hoạch.
- Không thiết kế lại driver/framework; dùng Flutter/Node/capture hiện có,0cloud/model/image/API-evaluation calls. Không cần emulator cho quality claim widget củaDay116.
- Một correction theo nguyên nhân cho mỗi nhánh harness mới; ba campaign đã STOPPED không được reset. Lượt replacement phải gắn root cause và nghĩa vụ rõ nhưW3.
- Hết một nhánh do lỗi lặp lại thì lưu evidence, tiếp tục phần độc lập còn làm được; không tạo thêm vòng wrapper/publication khi chưa có behavioral proof mới.
- Khi cần quyết định nghiệp vụ thật sự, gom câu hỏi và bằng chứng thành một gói; ordinary setup, sửa test, ảnh, analyze và rollback trong phạm vi không cần duyệt từng bước.
- Không dùng PASS_WITH_RISK để tự mở Day117. Nếu một nghĩa vụ bắt buộc vẫn chưa có oracle hoặc fail, Day116 tiếp tục BLOCKED và báo đúng phần còn lại.

Ước lượng kỹ thuật: **7–10 giờ làm tập trung** cho baseline hiện tại nếu không phát hiện lỗi sản phẩm mới ngoài phạm vi và nguồn đủ giải quyết mapping. Đây là ước lượng, không cam kết thời điểm PASS; đo lại sauW1–W3 theo số nghĩa vụ thật còn thiếu, không yêu cầu người dùng nhắn “tiếp tục” cho mỗi nhóm.

Retrospective: lỗi quy trình cần chặn là vòng phụ thuộc TEST/FIX và dùng aggregate suite làm proof owner. Các nguyên tắc evidence/Day scope hiện có đã bao phủ; chưa đề xuất thêm rule toàn cục. Biện pháp cụ thể nằm ở deviation-aware validator và backlog70row của kế hoạch này.
