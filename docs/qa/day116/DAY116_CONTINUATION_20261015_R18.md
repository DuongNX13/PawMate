# Day116 R18 — Notification và Vet permission owner entries

Day116 **BLOCKED**, Day117 **NOT_STARTED**. Tiến độ150binding:119 TESTED +5 NOT_APPLICABLE_VERIFIED +25 REVIEW_REQUIRED +1 RECONCILIATION_REQUIRED; còn26binding, cộng final reference/source/visual equivalence. Không coi số test xanh là whole-Day PASS.

## Đã chứng minh

12test tại320×568/text1/1.3/2, production widgets/providers và scoped router, API/location/map doubles khai báo:

- ST24/P114: Reminder -> CTA thông báo -> empty center, returnTo đúng -> Back về Reminder -> reenter -> CTA Profile tới Profile thật.
- ST24/P116: Profile -> icon thông báo -> empty center -> Back về Profile -> reenter -> CTA Profile tới Profile thật. Hai owner không dùng chung một execution. Zero mark-read/dismiss mutations. Hai empty CTA được kiểm tra hit-test48dp, semantics label/tooltip và tap action; chỉ Profile CTA được kích hoạt trong hành trình này, không claim Manage tới preferences.
- ST15/P107: Home shortcut -> map permissionDenied -> actual list fallback có clinic -> map current-location retry -> exact fixture10.7769/106.7009, one nearby request, ready.
- ST15/P109: List -> map reuse dataset không gọi GPS -> actual current-location yêu cầu quyền bị từ chối -> list fallback vẫn dùng được -> map current-location retry thành công. Không gán trực tiếp provider sang denied để giả lập entry.

30 accepted PNG/JSON/semantics triplets trong `captures-final-source`; các folder initial/final trước sửa exact-key chỉ là lịch sử, không được tính thêm. SELF_CHECK ảnh gốc text2 xác nhận CTA fallback/empty reachable sau scroll. Header có thể ở ngoài viewport do vị trí cuộn; không claim ảnh là toàn bộ trang. Nav labels text2 vẫn wrap xấu, visual-equivalence PENDING; không sửa ngầm nav đã khóa.

## Gates và giới hạn

- Focused12 PASS, affected186 PASS, full1213 PASS/0FAIL;1 existing skip `production logout revokes refresh and access tokens across sessions`, cần local backend và seeded E2E account, không tính PASS.
- Analyze exit0;244 current Node validator tests PASS/0skip. Historical all-history R5 validator failure vẫn giữ nguyên, chưa claim toàn bộ lịch sử xanh.
- Source708files, fingerprint `acd62097b2bb4a0a27fc9d6ff65273c41eb7bcf7a8a75f61c7cf473876c441c6`. Chỉ hai testfile mới soR17, mọi baseline source/build input trước đó không đổi. R16 APK hash042d1e3a445b13af56da0c88729da51dfe3ce296267955ee25ea1130903367ca tái sử dụng có điều kiện, không build mới.
- Không browser/emulator/cloud/native/realGPS/TalkBack/live backend; không production/config/assets/lock/SRS changes; không dependency/infra changes nên không mở dependency audit mới. TypeScript LSP unavailable, Node syntax/runtime tests thay kiểm tra harness; không cài toolchain. SELF_CHECK, không independent review.

## First failure và nghĩa vụ chưa đóng

Notification initial6FAIL vì helper cuộn xuống tìm Back nằm trên lazy viewport; một correction có căn cứ: scrollDelta âm cho Back ->6PASS, sau đó final12PASS với exact mark-all-read key lấy từ source. Không đổi production hay hạ touch/outcome oracle. Vet6test PASS lần đầu.

R5 historical diagnostic: `application-proof-r5.test.mjs` đọc live test body đã thay bằngR9. Thử đọc versioned R9 preimage không có đúng body nên `checkSave` vẫn từ chối; giữ unresolved, không sửa expected/old evidence hoặc thử lặp để lấy xanh. R17 Login timer branch vẫn STOPPED_TEST_DEFECT, không chạy lại.

26binding còn lại: ST01/P203,P213;ST02/P102,P203,P205,P213;ST03/P101,P213;ST04/P106;ST05/P205;ST13/P202;ST15/P113,P201,P202;ST16/P106,P202,P203,P206,P208;ST20/P210;ST23/P110,P205;ST24/P216;UX25/DT07,P214;UX28/P208. HealthHub SRS yêu cầu API/cache/error/loading nhưng source bundled sync; cần phân giải requirement/source, không tự N/A chỉ vì code không có network. Giữ150identity.

[Evidence R18](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r18>) gồm command/exit/stdout/stderr, baseline, first failures, captures và publication khi hoàn tất. Provenance/cleanup validator chỉ chứng minh local progress; không thay acceptance toànDay.

Retrospective: scroll helper phải biết target nằm trên hay dưới viewport; correction đã nằm trong test, nguyên tắc hiện có đủ bao phủ, không thêm permanent rule/memory.
