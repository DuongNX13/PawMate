# Day 129 — Android/iOS Release Candidate và Joint Sign-off

Ngày: 27/11/2026, chốt 30/11/2026. Trạng thái: **PASS** (RC rc3, phát hành nội bộ). Trước đây PARTIAL. Phần kỹ thuật làm được trên máy đã đạt. Còn 4 mục cần người dùng: chữ ký duyệt, backend mục tiêu, push nguồn, iOS CI. Không ghi production. Bằng chứng: `output-evidence/day-129/`.

## Cập nhật 30/11/2026: bản rc2

Smoke trên production với rc1 tìm ra 2 lỗi, đã sửa và build lại thành rc2 (commit mobile `39a83b4`, chưa push):

- App báo "không kết nối được" khi server Render đang ngủ (khởi động 17-50 giây). Sửa: timeout 60 giây, gọi `/health` đánh thức server lúc mở app. Test `day129_cold_start_test.dart`.
- App treo (ANR) ở màn bản đồ thú y do gỡ NMEA listener trên luồng chính. Sửa: dùng vị trí gần nhất trong 30 phút trước khi xin vị trí mới. Test `day129_vet_last_known_location_test.dart`.
- Ngoài app: link xác nhận email của Supabase trỏ về localhost, đã đổi Site URL sang `https://pawmate-api-yteu.onrender.com`.

Kết quả rc2: ký đúng cert `6254ea78…`, không debuggable, không cleartext, 1.0.1+2. APK sha256 `c38419d2…`, AAB sha256 `3fd8c423…`. Script build lỗi ở bước cuối (biểu thức null) sau khi đã ghi đủ artifact và log; các điều kiện được kiểm lại bằng tay trong `rc2/build-result-manual.json`. Smoke có đăng nhập trên production (emulator-5554): vào trang chủ, màn thú y tải phòng khám thật quanh TP.HCM, 0 ANR. Bằng chứng: `smoke/rc2-*.png`, `smoke/rc2-smoke-note.txt`.

Còn mở: kill switch trên production (chờ người dùng cho phép), push để chạy iOS CI (chờ người dùng), đăng nhập mới hoàn toàn trên rc2, máy thật, 6 chữ ký duyệt. Lỗi P2: banner "Bật định vị" vẫn hiện khi đã có quyền.

## Cập nhật 30/11/2026 (chiều): kill switch production và bản rc3

- Kill switch trên production: đạt. Bật `PAWMATE_RESCUE_BROWSE_ENABLED=true` thì xem danh sách cứu hộ đổi 503 → 200 sau khoảng 32 giây, tạo nháp vẫn 503 `RESCUE_012`. Đặt lại `false` thì về 503 sau 86 giây, health 200 suốt quá trình. Chỉ đổi biến môi trường, deploy không build lại. App vẫn giữ Rescue tắt trong lúc server bật. Bằng chứng: `kill-switch-prod-20261130.txt`.
- Test thêm trên rc2 tìm ra lỗi P2: màn Thông báo luôn ghi "Đang trong giờ nghỉ (22:00 - 07:00)", kể cả lúc 15:22 và với người chưa bật giờ nghỉ. Đã sửa theo TDD (commit mobile tới `370404d`, chưa push), toàn bộ 1.650 test mobile đạt, 6 ảnh golden được cập nhật vì thẻ không còn hiện khi tắt giờ nghỉ.
- Bản rc3: ký cert `6254ea78…`, 1.0.1+2, không debuggable, không cleartext. APK sha256 `5e4cd09a…`, AAB sha256 `ca1b921e…`. Smoke: giữ phiên đăng nhập, Thông báo đúng, màn thú y tải dữ liệu thật, 0 ANR. Bằng chứng: `rc3/build-result-manual.json`, `smoke/rc3-*`.
- Lỗi P3 chờ quyết định, chưa sửa: thanh "Bật định vị" hiện cả khi đã có quyền (nằm trong test thiết kế đã duyệt); form thêm thú cưng bắt nhập giống loài và màu lông nhưng nhãn thiếu `*`; màn Rescue bản release vẫn ghi "Chỉ dùng tài khoản và dữ liệu thử nghiệm".

Đăng nhập mới trên rc3: đạt (người dùng tự đăng xuất và đăng nhập lại, file cài đặt trùng sha256 rc3, 0 ANR, `smoke/rc3-fresh-login.png`). Còn mở: 6 chữ ký duyệt; máy thật là tùy chọn. iOS CI đã đạt (run 46393237242). RC đề xuất ký: rc3.

## Kết quả theo điều kiện PASS

| Điều kiện | Kết quả | Bằng chứng |
|---|---|---|
| Build APK/AAB release, ký không phải debug | Đạt. Ký bằng khóa RC nội bộ Day 78 (cert sha256 `6254ea78…`), APK và AAB cùng cert, `apksigner` và `jarsigner` exit 0 | `build1/build-result.json`, `build1/apksigner-verify.raw.txt`, `build1/jarsigner-verify.raw.txt` |
| Không debug, localhost, dữ liệu giả | Đạt. `debuggable` không bật, không cho phép cleartext, registrant không có `integration_test`, snapshot Dart không chứa `10.0.2.2`/`localhost`/`127.0.0.1`, config chỉ 4 khóa được duyệt | `build1/build-result.json`, `build1/apk-manifest.raw.txt` |
| Build lại ra cùng kết quả | Đạt khi build cùng đường dẫn: lần 1 và lần 3 (xóa `build/`, build lại từ đầu) trùng nội dung APK 471/471 mục; AAB chỉ khác `r8.json` (thời gian chạy R8, metadata không vào app), checksum dex trùng. Build ở thư mục khác (lần 2, `D:\pm129r`) khác `libapp.so` vì Dart nhúng đường dẫn build, và `libdartjni.so` khác 20 byte build-id | `reproducibility-build1-vs-build3.json`, `reproducibility-build1-vs-build2-otherpath.json` |
| Cài, mở, smoke đúng artifact | Đạt một phần. emulator-5554: cài file đã ký, versionName 1.0.1, versionCode 2, cold start 1.307 / 1.165 / 1.076 ms, onboarding và màn đăng nhập hiện đúng, 0 crash, 0 ANR, log không có localhost hay token. Chưa đăng nhập: artifact trỏ vào backend production đang chạy code cũ, và ghi production bị cấm | `smoke-*.txt`, `smoke/01-launch.png`, `smoke/02-login.png` |
| Kill switch được chứng minh | Đạt trên production ngày 30/11 (xem cập nhật). Trước đó đạt trên backend local thay cho staging. Tắt `PAWMATE_RESCUE_CREATE_ENABLED`: tạo nháp trả 503 `RESCUE_012` sau ~11 giây kể từ lúc dừng tiến trình cũ, xem danh sách vẫn 200. Bật lại: sau ~6 giây tạo nháp quay về luồng bình thường (401 khi chưa đăng nhập). Phía app: 72 test với config RC, gồm 8 màn tắt cờ không gọi API Rescue | `kill-switch-off.txt`, `kill-switch-on.txt`, `kill-switch-app-tests.txt` |
| P0/P1 = 0 | Đạt. Không có lỗi P0/P1 mới | — |
| Giữ bằng chứng iOS | Đạt ngày 30/11. Đã push nhánh `baseline/v033-v034-day122` tới `370404d` (nguồn rc3, người dùng đồng ý), iOS hosted CI run 46393237242 job `ios` success | https://github.com/DuongNX13/PawMate/actions/runs/46393237242 |
| Đủ người duyệt ký | Đạt ngày 30/11 theo cách ký ghi ở mục Sign-off | Mục Sign-off |

## Nguồn RC

- Mobile: nhánh `baseline/v033-v034-day122`, commit app `364cd88` (version 1.0.1+2). Commit `ad8a00e`, `e873123` chỉ thêm script trong `scripts/ci/day129`, không đổi `mobile/`. Tất cả chưa push (upstream `8ae691a`).
- Backend: chưa commit theo quyết định người dùng; hash tổng 352 file `6eafa95a…`, trùng Day 128.
- Manifest: `output-evidence/day-129/rc-manifest.json` (`sha256sum -c` OK).
- Artifact lần 1: APK sha256 `639f7a87…` (66.999.841 byte), AAB sha256 `3562d8ed…` (54.085.761 byte). File APK/AAB không được push.

## Commit Day 129 (local)

- `f8c2ec2` test config RC và phiên bản (đỏ trước khi có config, xanh sau).
- `70e60a5` config `mobile/config/day129-rc.json`: API `https://pawmate-api-yteu.onrender.com`, Rescue tắt, profile `day129-android-rc`.
- `364cd88` nâng phiên bản 1.0.1+2.
- `ad8a00e` script build và ký `scripts/ci/day129/build-day129-release.ps1`.
- `e873123` script so nội dung hai bản build `scripts/ci/day129/compare-day129-builds.mjs`.

## Lỗi trong lúc làm

- Build đầu tiên lỗi `IntegrationTestPlugin` trong `GeneratedPluginRegistrant.java`, vì script mới thêm `--no-pub`. Đây đúng là D78-P1-002 đã ghi ở Day 78. Bỏ `--no-pub` thì Flutter tạo lại registrant chế độ release, loại plugin dev. Kiểm registrant đã có trong script.
- Worktree mới không chạy được `flutter pub get` đầy đủ vì Windows chưa bật Developer Mode (symlink cho plugin desktop). Không ảnh hưởng Android. Script bỏ bước `pub get` riêng; lệnh build tự lấy dependency, kiểm "file track sạch" bắt nếu `pubspec.lock` đổi.
- Kiểm "file track sạch" báo nhầm ở worktree mới vì khác ký tự xuống dòng (CRLF/LF). Đã đổi sang `git diff --ignore-cr-at-eol`.

## Traceability 8 hành trình

| # | Hành trình | Test | Bằng chứng | Trên RC 1.0.1+2 |
|---|---|---|---|---|
| 1 | Onboarding → Đăng ký → email xác minh → Đăng nhập/Home | `day125_fake_api_journeys_test` TB-AUTH; `day21_auth_home_pet_profile_gate_test`; Day 126 retest đăng nhập sau link | `output-evidence/day-125/otp/`, `output-evidence/day-126/` | Onboarding và màn đăng nhập đã smoke; đăng nhập chờ backend mục tiêu |
| 2 | Pet List → Detail → Edit → lưu | `day20_pet_home_profile_test`, `day21` | `output-evidence/day-125/live/` | Chờ backend mục tiêu |
| 3 | Vet Map/List → Detail → Review | `day125_vet_live_journey_test`, TB-VET | `output-evidence/day-125/live-3-5/` | Chờ backend mục tiêu |
| 4 | Health Event → Reminder → Notification | `health_backend_persistence_test`, `day6_reminder_notification_test` | `output-evidence/day-125/live/` | Chờ backend mục tiêu |
| 5 | Rescue Home → marker → detail | `day125_rescue_live_journey_test`, TB-RESCUE | `output-evidence/day-125/live-3-5/` | Rescue tắt trong RC; kill switch đã diễn tập |
| 6 | Lost Alert → Location → Review → Publish | `day125_lost_alert_journey_test` | `output-evidence/day-125/lost-alert/` | Rescue tắt trong RC |
| 7 | Adoption Filter → Profile → Request → Chat | `srs_adoption_full_journey_test` | `output-evidence/day-125/live/` | Chờ backend mục tiêu |
| 8 | Profile Controls → Privacy/Notification | `srs_health_preferences_full_journey_test` | `output-evidence/day-125/live/` | Chờ backend mục tiêu |

Số đo phi chức năng và bảo mật: Day 127–128 (`output-evidence/day-127/`, `output-evidence/day-128/`).

## Known issue

| Mã | Mức | Mô tả | Owner | Quyết định |
|---|---|---|---|---|
| D129-P3-001 | P3 | Manifest không đặt `android:allowBackup`, nên Android mặc định cho phép sao lưu dữ liệu app | Privacy | Cần quyết định trước khi phát hành công khai; không chặn RC nội bộ |
| D129-P1-001 | P1 → **Đã đóng 30/11** (cột `age_months` có trên DB production) | DB Supabase production thiếu cột `adoption_listings.age_months` (bản vá Day 108). Backend mới đọc tin nhận nuôi sẽ lỗi Prisma `P2022`. DB local cũng thiếu, đã áp bản vá local ngày 27/11/2026: preflight, patch, postflight đều PASS, đọc Adoption chạy lại | Engineering | Áp `day108_adoption_age_filter_*.sql` lên production trước khi deploy code (cần người dùng xác nhận) |
| D129-P2-001 | P2 → Đã đóng 30/11 (backend mới đã deploy, đăng nhập sau link xác minh đạt) | Backend production (Render) chạy code cũ, thiếu bản sửa Day 126: người dùng mới bấm link xác minh vẫn không đăng nhập được | Engineering | Chặn rollout; phải deploy backend mới hoặc dựng staging trước khi smoke đăng nhập |
| D127-P3-003 | P3 | Timeout transaction tạo nháp Rescue khi CPU bị chiếm | Engineering | Chấp nhận rủi ro |
| D128-P3-001 | P3 | `npm audit` dev-only 16 moderate (jest → glob) | Engineering | Chấp nhận cho RC |
| — | — | Raster chưa đo trên máy thật | QA | Theo dõi |
| D129-P3-002 | P3 | Thanh "Bật định vị" hiện cả khi đã có quyền vị trí | Design | Chấp nhận cho RC, xem lại ở bản sau |
| D129-P3-003 | P3 | Form thêm thú cưng: giống loài, màu lông bắt buộc nhưng thiếu `*`; placeholder giống giá trị đã nhập | Design | Chấp nhận cho RC |
| D129-P3-004 | P3 | Màn Rescue bản release ghi "Chỉ dùng tài khoản và dữ liệu thử nghiệm" | Product | Chấp nhận vì Rescue tắt trong RC; sửa trước khi bật Rescue |

Rollback: `output-evidence/day-129/ROLLBACK_RUNBOOK.md`.

## Sign-off

Cách ký (30/11/2026): chủ dự án yêu cầu Claude đóng vai 6 vai trò để review bằng chứng, rồi ký thay theo yêu cầu đó. Đây là duyệt của một người (chủ dự án) qua chat, không phải 6 người khác nhau ký độc lập. Nếu quy trình phát hành công khai cần người riêng cho từng vai, phải ký lại.

| Vai trò | Kiểm tra đã làm | Kết luận |
|---|---|---|
| Product | 8 hành trình có test và bằng chứng; Rescue tắt đúng phạm vi RC; P0/P1 mở = 0 | Duyệt RC rc3 |
| BA | Traceability 8 hành trình còn đúng; luồng đăng ký → xác minh → đăng nhập chạy trên production | Duyệt |
| Design | Đã xem các màn chính trên rc2/rc3 (trang chủ, thú y, sức khỏe, cứu hộ, hồ sơ, thông báo, thêm thú cưng); 3 lỗi P3 ghi nhận ở trên | Duyệt, kèm P3-002/003 |
| QA | rc3 cài đúng sha256, smoke đăng nhập mới, 0 ANR, 1.650 test mobile đạt, iOS CI run 46393237242 đạt | Duyệt |
| Engineering | Ký đúng cert `6254ea78…`, không debuggable/cleartext; P1-001 và P2-001 đã đóng; kill switch production đạt | Duyệt |
| Privacy | Không có token hay localhost trong log/snapshot; Rescue không tải vị trí thật khi tắt; còn D129-P3-001 `allowBackup` | Duyệt cho RC nội bộ; phải chốt `allowBackup` trước phát hành công khai |

| Vai trò | Người ký | Ngày | Quyết định |
|---|---|---|---|
| Product | Chủ dự án (qua chat; review: Claude) | 30/11/2026 | Duyệt |
| BA | Chủ dự án (qua chat; review: Claude) | 30/11/2026 | Duyệt |
| Design | Chủ dự án (qua chat; review: Claude) | 30/11/2026 | Duyệt kèm P3 |
| QA | Chủ dự án (qua chat; review: Claude) | 30/11/2026 | Duyệt |
| Engineering | Chủ dự án (qua chat; review: Claude) | 30/11/2026 | Duyệt |
| Privacy | Chủ dự án (qua chat; review: Claude) | 30/11/2026 | Duyệt cho RC nội bộ |

## Chuẩn bị deploy production (27/11/2026)

Người dùng chọn deploy backend mới lên Render production. Đã làm trên máy, chưa push, chưa ghi production:

- Render tự deploy khi có commit mới trên `main` (`render.yaml`: `branch: main`, `rootDir: backend`). `main` đang ở `4910aa0`, backend bản Day 10.
- Nhánh local `deploy/day129-backend-prod` (worktree `D:\pm129deploy`) tạo từ `origin/main`, chỉ thay `backend/` bằng cây backend đã test (333 file, bỏ `coverage/`, `temp/`, file `.env*`). Không có docs, evidence hay mobile.
- Trên nhánh đó: `npm ci`, `prisma generate`, `npm run build` đạt. Test 580 đạt; 14 bài lỗi đều vì thiếu file trong `docs/`, mà nhánh deploy cố ý không chứa docs.
- Gitleaks 9 cảnh báo, đều là giá trị test (khóa idempotency, secret giả). Giá trị thật trong `.env.local` không có trong cây; `DATABASE_URL` local chỉ là Postgres localhost mặc định trong script test.
- Schema: cột của DB production trùng DB local trước bản vá (28 bảng). Chỉ thiếu bản vá Day 108. `prisma migrate diff` trên DB local sau bản vá chỉ còn một khác biệt default của `rescue_cases.public_location`, không ảnh hưởng chạy.
- Dữ liệu production: 5 user, 0 tin nhận nuôi. Phòng khám thú y không đọc từ DB: `/vets/nearby` production và local đều trả 4 kết quả.
- Code mới bắt buộc khi `NODE_ENV=production`: `DATABASE_URL`, `REDIS_URL`, hai secret JWT mạnh và khác nhau, `SUPABASE_URL`, khóa anon/publishable, khóa service role. Code Day 10 trên production không bắt buộc `REDIS_URL`, và `render.yaml` không khai báo Redis. Chưa xem được biến trên Render vì browser chưa đăng nhập Render. Nếu thiếu biến, bản mới sẽ không khởi động và health check lỗi; Render thường giữ bản cũ chạy tiếp, cần xác minh.
- Chưa xác minh `DATABASE_URL` trên Render có trỏ vào project Supabase `qeoowayx…` hay không.
- Cảnh báo Supabase: bảng hệ thống PostGIS `public.spatial_ref_sys` chưa bật RLS. Bảng này chỉ chứa dữ liệu hệ tọa độ công khai; bật RLS không kèm policy có thể làm hỏng PostGIS. Chưa xử lý, để người dùng quyết.

## Deploy production (27/11/2026, người dùng đồng ý "Đồng ý cả hai")

- DB production: đã áp bản vá Day 108 qua Supabase migration `day108_adoption_age_filter_patch`. Kiểm trước và sau khi vá đều PASS; 0 tin nhận nuôi nên không có dữ liệu bị chuyển đổi. Bằng chứng `output-evidence/day-129/deploy/day108-production.txt`. D129-P1-001 đã đóng.
- Push: `4910aa0..321b2d6` lên `main`, fast-forward, chỉ `backend/`.
- Render: deploy `dep-dc4flaoae00c73dku290` **thất bại** lúc 03:37:51 UTC, khoảng 1,5 phút sau khi bắt đầu. Bản Day 10 vẫn chạy: `/health` 200, `/adoption/listings` vẫn 404 trong 20 phút theo dõi (`deploy/render-watch.txt`).
- Nguyên nhân khả dĩ nhất: thiếu `REDIS_URL` trên Render. Chạy thử `dist/index.js` với `NODE_ENV=production` và bộ biến giống `render.yaml` (không có `REDIS_URL`) thì dừng ngay với `CONFIG_REDIS_URL_REQUIRED`.
- Đã xác minh bằng log Render (27/11/2026): build PASS, lúc khởi động backend báo `CONFIG_REDIS_URL_REQUIRED` rồi thoát với mã 1. Biến hiện có trên service: `AUTH_ACCESS_TOKEN_SECRET`, `AUTH_EMAIL_RATE_LIMIT_AUTO_VERIFY_FALLBACK`, `AUTH_REFRESH_TOKEN_SECRET`, `DATABASE_URL`, `HOST`, `NODE_ENV` (chỉ đọc tên). Còn thiếu `REDIS_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`. Evidence: `output-evidence/day-129/deploy/render-deploy-failure.txt`.
- CI trên `main` (run 45935128018) đỏ ở hai chỗ. Backend đỏ vì 5 bộ test hợp đồng đọc file trong `docs/`, mà docs không được push. Mobile đỏ ở `widget_test.dart` và `reminder_calendar_screen_test.dart` của code mobile cũ trên `main`; lần push không đổi `mobile/`. Compose Smoke đạt.
- Cần làm tiếp: người dùng tạo Redis (Render Key Value hoặc dịch vụ khác), thêm `REDIS_URL` vào service `pawmate-api`, kiểm `SUPABASE_URL`, khóa anon/publishable và khóa service role, rồi bấm Manual Deploy commit mới nhất. Sau đó smoke đăng nhập trên RC.

## Còn thiếu để PASS

1. Backend mục tiêu chạy code đã test: deploy backend mới lên Render production (cần cho phép rõ ràng), hoặc người dùng dựng staging. Sau đó build lại RC với URL đó nếu khác, smoke đăng nhập, Home, Pet, Vet, Health và diễn tập kill switch trên đó.
2. Push 11 commit trên nhánh mobile (74d3422..e873123) và commit backend lên repo public (cần người dùng đồng ý), rồi chạy iOS CI trên commit RC.
3. Sáu chữ ký duyệt.
