# D142-T03 - Quyền token, ghim action, cách ly PR

Ngày: 09/12/2026. Trạng thái: PASS phần cấu hình (PR 24 xanh 8/8, đã merge 6a25e76). Còn 1 việc của chủ repo: chuyển 2 secret vào environment.

PR: https://github.com/DuongNX13/PawMate/pull/24, nhánh `ci/day142-t03-workflow-hardening`, tách từ `main` 650040e.

## Trạng thái repo đọc được (chỉ đọc, không sửa setting)

| Mục | Giá trị | Ý nghĩa |
|---|---|---|
| Repo | public, cho fork | PR từ người lạ chạy được workflow `pull_request` |
| Quyền mặc định `GITHUB_TOKEN` | `read`, không duyệt PR | Tốt |
| Duyệt chạy workflow cho fork | `first_time_contributors` | Chỉ người đóng góp lần đầu phải chờ duyệt |
| Bắt buộc ghim SHA ở mức repo | tắt | Dựa vào policy check trong CI |
| Branch protection `main` | 2 required check (Backend, Mobile), áp cho admin, 0 review | `Secret scan`, `CodeQL`, `Workflow policy` chưa bắt buộc |
| Environment | `main`, `pawmate-api` | Secret chưa gắn vào environment có reviewer |

## Cách ly PR

- Không workflow nào dùng `pull_request_target` hoặc `workflow_run`.
- Workflow có secret (`data-retention`, `reminder-worker`, `day7-cloud-schema-proof`, `fly-staging`) chỉ chạy theo lịch hoặc chạy tay, không chạy trên PR. Vì vậy PR từ fork không đọc được secret.
- `android-debug-apk` (có upload artifact) chỉ chạy tay; input URL đi qua biến môi trường, không chèn thẳng vào lệnh shell.

## Thay đổi

| Việc | File |
|---|---|
| `permissions: contents: read`, ghim SHA, `persist-credentials: false` | 6 workflow còn lại |
| Bỏ `setup-flyctl@master`, ghim action 1.5 và flyctl 0.5.29 | `fly-staging.yml` |
| Flutter 3.41.6 lên 3.44.7 | `android-debug-apk.yml` |
| Policy check và job `Workflow policy` | `scripts/ci/check_workflows.py`, `ci.yml` |

## Kết quả kiểm trên máy

- Policy check trên 8 workflow: 0 lỗi, exit 0.
- Fixture xấu (`pull_request_target`, `contents: write`, `actions/checkout@v4`): 4 lỗi đúng, exit 1.
- 8 file YAML parse được.

## Chưa kiểm hoặc cần người dùng chốt

- CI trên PR 24 chưa có kết quả.
- 5 workflow chạy tay hoặc theo lịch chưa chạy với bản ghim mới.
- Đổi setting repo (cần người dùng duyệt): thêm `Secret scan`, `CodeQL`, `Workflow policy` vào required check; bật bắt buộc ghim SHA; chuyển duyệt fork sang `all_external_contributors`; gắn secret vào environment có reviewer.

## Ghi chú từ lần merge PR 7

- CI, CodeQL, Compose Smoke trên `main` (650040e) xanh. Backend production trả `/health` 200 lúc 05:01 UTC; chưa xác minh Render đang chạy đúng commit 650040e vì không có quyền đọc Render.
- Dependabot chạy lần đầu: cập nhật bảo mật cho `glob` và `minimatch` báo `security_update_not_possible` (gói dev, phiên bản vá vướng ràng buộc của gói cha). Đưa vào sổ advisory ở T04.

## Đổi setting repo (người dùng duyệt 09/12/2026)

| Setting | Trước | Sau | Trạng thái |
|---|---|---|---|
| Required check trên `main` | Backend, Mobile | thêm `Secret scan`, `Workflow policy`, `CodeQL (javascript-typescript)`, `CodeQL (actions)` | Đã đổi, đọc lại qua API khớp |
| Duyệt workflow cho PR người ngoài | `first_time_contributors` | `all_external_contributors` | Đã đổi, đọc lại khớp |
| Environment cho secret | không có | `ops-manual` (cần chủ repo duyệt, chỉ nhánh protected), `ops-scheduled` (chỉ nhánh protected, không cần duyệt để job theo lịch vẫn chạy) | Đã tạo; 4 workflow dùng secret được gắn environment trong PR 24 |
| Bắt buộc ghim SHA | tắt | bật (`sha_pinning_required: true`) | Bật sau khi merge PR 24; CI, CodeQL, Compose Smoke trên 6a25e76 khởi động bình thường |

PR 24 lần chạy trước khi gắn environment: 8/8 check xanh.

Việc chỉ chủ repo làm được: repo hiện có 2 secret ở mức repo (`PAWMATE_REMINDER_DATABASE_URL`, `PAWMATE_RETENTION_DATABASE_URL`). Cần tạo lại chúng trong environment (`ops-scheduled` cho retention, `ops-manual` cho reminder) rồi xóa bản ở mức repo; Claude không đọc được giá trị secret nên không chuyển được. Các secret khác mà workflow nhắc tới (Supabase, Fly, migration URL) không có ở mức repo.

## Merge PR 24

PR 24 xanh 8/8 (kể cả sau commit gắn environment), merge vào `main` thành 6a25e76, sau đó bật bắt buộc ghim SHA. Lúc ghi, 2 secret vẫn ở mức repo, 2 environment chưa có secret.
