# Day 132 — kiểm tra ảnh chat nhận nuôi riêng tư

**Kết luận:** `BLOCKED`, chưa có exit gate PASS. Đây là checkpoint, không phải bàn giao Day 132 hoàn tất; Day 133–137 chưa được mở.

## Đã triển khai và kiểm chứng local

- `adoption_chat` dùng bucket riêng tư; đường tải trả về client là API proxy có xác thực, không phải public/signed download URL. Request ticket, complete và attach gắn đúng thread/owner; read kiểm tra quan hệ participant trên từng request. Media khác (pet, Rescue, listing) giữ contract public hiện có.
- API ảnh trả `Cache-Control: private, no-store, max-age=0`, `Vary: Authorization`, `Pragma: no-cache` và `nosniff`; anonymous bị 401, outsider/revoked bị 404 trước khi đọc bytes. Storage outage được tách khỏi object không tồn tại.
- Flutter tải ảnh bằng bearer API vào memory, không fallback về legacy public URL. 401 hiển thị CTA đăng nhập lại và giữ return-to đúng chat; 403/404 không gợi ý tải lại vô hạn. Test widget đã chứng minh cả CTA điều hướng.
- Test counterfactual cuối: object key đúng thread nhưng sai `mediaId` từng được quảng bá `downloadPath` (RED exit 1); sau ràng buộc chính xác `mediaId`, cùng test GREEN exit 0. Các RED/GREEN khác của ticket không gắn thread và public write được lưu ở lượt Day 132 trước.
- Diễn tập local copy/hash, bỏ public path, xử lý orphan và rollback chỉ vào private: 9/9 check, 4/4 test runner. Xem `DAY132_MIGRATION_DRY_RUN_REPORT.md`.

## Regression trên source hiện tại

| Kiểm tra | Kết quả |
|---|---|
| Backend `npm test -- --runInBand` | exit 0: 406 pass, 10 skip điều kiện DB có sẵn; skip không được tính PASS |
| Backend `npm run build`, `npm run lint`, `npm run prisma:validate` | đều exit 0 |
| Backend `npm run test:coverage` | exit 0; lines 82,71%, statements 82,67%, branches 66,88% — không gọi branch coverage là đạt 80% |
| Backend `npm audit --omit=dev --audit-level=high` | exit 0; không phát hiện vulnerability |
| Flutter `test --no-pub test/features/adoption` | exit 0: 130 pass trên source/test cuối |
| Flutter widget chat sau bổ sung test return-to | exit 0: 13 pass |
| Flutter targeted analyze | exit 0, không có issue |
| Flutter debug APK | exit 0, APK 172.969.889 byte, SHA-256 `edf7d76727d4d9944eba9fec1b51a3b3da570d798774db335ab22de361aef0a3` |

Build Android in cảnh báo Kotlin daemon và chuyển sang fallback; process trả exit 0 và APK tồn tại với hash trên. Đây là build proof, **không** phải device/runtime proof. Flutter dùng alias ổ đĩa tạm do đường dẫn workspace chứa khoảng trắng; alias đã được tháo sau test/build.

## Vì sao chưa PASS

Roadmap yêu cầu D132-V01 kiểm tra cả API, direct object GET và bucket list; V02 cần revocation/cache; V04 cần cutover public path trên staging. Hiện chỉ có local filesystem fixture từ D130, **không có Supabase/Storage disposable được chỉ định và cho phép**. Không có cloud/production mutation nào được thực hiện; fixture không thể chứng minh ACL, policy, CDN hay cache thực. V01/V02/V04 vì thế chỉ đạt một phần. Mười test DB integration opt-in cũng vẫn skip, được ghi riêng chứ không lấp bằng mock.

Kiểm tra tiếp ngày 24/09: browser Codex truy cập dashboard Supabase nhưng dừng ở trang đăng nhập; chưa quan sát được organization/project nào, nên không thể xác nhận project disposable. Máy hiện không có lệnh `supabase`, `docker` hoặc `podman` để khởi động Supabase Storage local. Đây là kết quả kiểm tra môi trường, không phải bằng chứng ACL. Tab đăng nhập được giữ để operator tiếp tục nếu chọn dùng cloud. Không nhập credential, không tạo project/bucket/object và không thay policy.

Sau khi operator đăng nhập (24/09, khoảng 16:17 ICT), dashboard của `DuongNX13's Org` cho thấy đúng một project: `DuongNX13's Project`, ref `qeoowayxfqyhfcgnrfnv`, trạng thái **paused**. Ref này được tài liệu [Day 34 rescue migration review](../../phase2/day34_rescue_migration_review.md) ghi rõ là **Supabase production**; `D59-ENTRY-20260729.json` cũng dùng cùng `cloudProject`. Vì thế project đang thấy **không phải** mục tiêu disposable cho Day 132. Không bấm Resume, không tạo fixture, không đọc Storage object và không thay policy. Câu hỏi xác nhận dùng project này làm disposable trước đó được thay bằng yêu cầu một project tách biệt; đăng nhập không mở rộng phạm vi cho phép của D132 entry gate.

Sau khi người dùng tự resume project trong cùng ngày, trang tổng quan hiển thị **Healthy**. Quan sát này chỉ xác nhận project production đã chạy lại; không chứng minh project trống hay được phép dùng làm fixture. Không mở bucket/object hoặc chạy backend vào project này. Bổ sung chốt offline `scripts/qa/day132/validate-live-target.mjs`: từ chối cứng ref production, URL/ref không khớp và phạm vi cleanup thiếu an toàn. Test mới 19/19 PASS; cùng 4/4 test dry-run cũ PASS. Coverage của hai runner: lines 93,27%, branches 82,89%. Kết quả `PREFLIGHT_PASS_LOCAL` chỉ xác nhận định dạng/khai báo, **không** xác nhận target disposable, quyền cloud hay V01–V04. Cần project riêng và kiểm tra độc lập trước mọi lệnh Storage.

User sau đó xác nhận app chưa launch, không có dữ liệu user và cho phép đọc metadata cùng fixture Day 132 thuộc lượt test, nhưng **không** cho phép sửa policy/bucket hiện có hoặc object cũ. Read-only inventory phát hiện `Total: 16 users` trong Auth (không đọc định danh), sáu bucket và thiếu `adoption-chat-media-private`; hai bucket Rescue hiện có hiển thị trống. Đã tạo [prelaunch-main preflight](DAY132_PRELAUNCH_MAIN_PREFLIGHT_20260924.md) để ghi rõ ngoại lệ và các điều kiện dừng. Một câu hỏi bổ sung về nguồn gốc 16 user và quyền tạo bucket private mới đang chờ trả lời; chưa có cloud write. Mã Storage có thêm chế độ `verify_existing` chỉ đọc; ba test counterfactual RED trên mã cũ rồi 11/11 focused GREEN; build/lint và dependency audit PASS. Full backend coverage chạy 409 PASS, 10 skip điều kiện; skip vẫn không là bằng chứng V01–V04.

Preflight tiếp theo đã bỏ nhu cầu dùng hoặc phân loại 16 account có sẵn: harness được khóa để chỉ tạo/xóa identity mang run ID và không đọc/sửa account cũ. Một validator riêng cho ngoại lệ prelaunch-main đạt 17/17; tổng ba bộ script Day 132 đạt 40/40. Regression sau wiring injection đạt 410 PASS, 10 skip điều kiện, 0 fail; build/lint/Prisma/audit đều PASS. Cloud preflight chỉ-đọc xác nhận hai bucket Rescue khớp cấu hình, còn `adoption-chat-media-private` vẫn thiếu. Không có cloud write. Evidence: `output-evidence/security/day-132/prelaunch-main-readonly-20260924/storage-preflight.json`.

Gate Day 131 gốc vẫn giữ SHA-256 `6da03fdba5dd9774e0dbeda509f545c86ab0c895ebec98877caf4d30ee6281f7`. Validator lịch sử hiện báo bốn `hash_or_size_mismatch` vì source đã đổi bởi Day 132; không sửa gate cũ hoặc trình bày validator hiện tại là PASS. Regression hiện tại dùng source fingerprint mới của checkpoint Day 132.

## Điều kiện để tiếp tục

Để tiếp tục trên project prelaunch-main đã được xác nhận, cần phê duyệt riêng việc tạo duy nhất bucket `adoption-chat-media-private` (private, 50 MiB, JPEG/PNG/WebP/MP4). Sau readback cấu hình, chạy trực tiếp anonymous/authenticated outsider GET + bucket list, participant A/B, revoke, cache/TTL và staging cutover/rollback bằng identity/object mang run ID; chỉ xóa fixture thuộc run. Không đưa credential vào báo cáo, không đụng 16 account hoặc object có sẵn.

Chỉ khi D132-V01…V04, regression và cleanup đều PASS mới tạo exit gate Day 132 và mở Day 133; Day 134…137 cũng phải qua exit gate của Day trước. Không xóa object live hoặc flip cả bucket theo mặc định.
