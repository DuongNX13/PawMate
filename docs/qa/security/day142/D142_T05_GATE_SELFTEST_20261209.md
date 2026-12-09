# D142-T05 - Tự kiểm tra gate bằng fixture sạch và fixture xấu

Ngày: 09/12/2026. Trạng thái: PARTIAL. PR 26 đã merge. PR 27 đóng 2 lỗ hổng còn lại, 11/11 check xanh, chưa merge. Còn thiếu: chuyển secret DB vào environment, `Gate self-test` và `CodeQL canary` chưa là check bắt buộc.

PR: https://github.com/DuongNX13/PawMate/pull/26 (draft, xếp chồng trên PR 25), nhánh `ci/day142-t05-gate-selftest`.

## Thay đổi

- `scripts/ci/required_checks.txt`: 6 check bắt buộc trên `main`, khớp branch protection đọc qua API ngày 09/12/2026.
- `scripts/ci/check_required_jobs.py`, chạy trong job `Workflow policy`: đỏ nếu check bắt buộc không có job, hoặc job có `if:`, `continue-on-error` ở job hay step.
- `scripts/ci/selftest_gates.sh`, job `Gate self-test`. Fixture xấu sinh lúc chạy, không commit, để secret scan và Dependabot không bắt nhầm.

## Kết quả trên CI thật

Run 48278286326, job `Gate self-test`:

| Gate | Fixture | Kỳ vọng | Exit |
|---|---|---|---|
| Secret (gitleaks 8.30.1, kiểm sha256) | thư mục chỉ có `${DATABASE_URL}` | qua | 0 |
| Secret | token ngẫu nhiên dạng GitHub PAT | chặn | 1 |
| Dependency (`npm audit --omit=dev --audit-level=high`) | `ws` 8.23.1 | qua | 0 |
| Dependency | `ws` 8.21.0 (GHSA-37g9-w4hg-h9qr, high) | chặn | 1 |
| Workflow policy | 9 workflow của repo | qua | 0 |
| Workflow policy | `pull_request_target`, `contents: write`, `checkout@v4` | chặn | 1 |
| Required jobs | workflow của repo | qua | 0 |
| Required jobs | bỏ job `secret-scan` | chặn | 1 |
| Required jobs | job backend có `if: false` | chặn | 1 |
| SBOM manifest | manifest nguyên vẹn | qua | 0 |
| SBOM manifest | SBOM mobile bị thay sau khi build | chặn | 1 |

Kết quả: 11/11 đúng, `gate self-test: 0 failure(s)`.

## Đối chiếu oracle Day 142

| Oracle | Trạng thái |
|---|---|
| D142-V01 secret/SAST/dependency gate: fixture xấu bị chặn, fixture sạch qua | Đạt. CodeQL canary (PR 27, run 48312696738): `bad.js` bị báo `js/command-line-injection`, `clean.js` không bị báo |
| D142-V02 job bị bỏ hoặc bị skip làm gate đỏ | Đạt. Sổ `scripts/ci/advisory_exceptions.json` được job Backend kiểm; self-test có 4 ca: hợp lệ qua, hết hạn, thiếu trong sổ, và lỗi high ở production đều bị chặn |
| D142-V03 quyền PR và tách signing | Đạt ở mức cấu hình (T03). Secret DB chưa chuyển vào environment |
| D142-V04 SBOM bị sửa bị chặn | Đạt cho SBOM bị thay; manifest khớp lockfile được kiểm trong job SBOM |

## Chưa làm

- `Gate self-test` và `CodeQL canary` chưa phải check bắt buộc (người dùng hoãn, 09/12/2026).
- 2 secret DB chưa chuyển vào environment (việc của chủ repo).

## Bổ sung PR 27 (09/12/2026)

- `cross-spawn` 7.0.6 lên 7.1.2 và `qs` 6.16.0 lên 6.17.1 trong lockfile, không đổi major. Advisory backend: 31 xuống 29, critical về 0.
- Còn 4 advisory moderate thuộc `glob` và `minimatch`, chỉ ở dev (chuỗi jest/eslint). Đã ghi ngoại lệ, có owner, hạn 31/01/2027. Sửa thật cần nâng major jest 30 và eslint 9.
- CodeQL trên PR chỉ giữ kết quả nằm trong diff. Vì vậy job canary tắt bộ lọc này (`CODEQL_ACTION_DIFF_INFORMED_QUERIES=false`) và không checkout repo.
