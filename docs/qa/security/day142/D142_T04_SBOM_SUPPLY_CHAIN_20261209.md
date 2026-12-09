# D142-T04 - SBOM, provenance, ký app và sổ advisory

Ngày: 09/12/2026. Trạng thái: PARTIAL (đã kiểm trên máy; PR 25 chưa có kết quả CI, chưa merge).

PR: https://github.com/DuongNX13/PawMate/pull/25, nhánh `ci/day142-t04-sbom`, tách từ `main` 6a25e76.

## Artifact và nơi build

| Artifact | Build ở đâu | Input chính | SBOM | Ghi chú |
|---|---|---|---|---|
| Backend production | Render, `runtime: node`, `npm ci --include=dev` | `backend/package-lock.json` | SBOM lockfile backend | Render không dùng `backend/Dockerfile`; gói dev được cài trên máy production |
| Image backend | Docker Compose, CI | `backend/Dockerfile`, lockfile | SBOM image | Image cài cả gói dev, chạy bằng root, base `node:20-alpine` không ghim digest. Thuộc D143 |
| APK debug | GitHub `android-debug-apk` (chạy tay) | `mobile/pubspec.lock` | SBOM lockfile mobile | Ký bằng debug key |
| IPA iOS | Codemagic | `mobile/pubspec.lock` | SBOM lockfile mobile | Ký trong Codemagic, `xcode: latest` chưa ghim |

## Thay đổi trong PR 25

- Workflow `Supply chain`: build image backend, tạo 3 SBOM CycloneDX (syft v1.57.2), tạo và kiểm `sbom-manifest.json`, upload artifact 90 ngày, attestation provenance khi push vào `main`.
- Manifest ràng buộc: commit, run, runner (`ImageOS`, `ImageVersion`), phiên bản syft, sha256 của `package.json`, `package-lock.json`, `Dockerfile`, `pubspec.yaml`, `pubspec.lock`, image ID, sha256 và số component của từng SBOM.
- `verify` tính lại hash: đổi lockfile hoặc SBOM sau khi build thì đỏ. SBOM chứa chuỗi giống credential (JWT, URL có mật khẩu, private key, token GitHub/Stripe/Slack) thì đỏ.
- Quyền `id-token`/`attestations: write` chỉ cho job SBOM; policy check chặn ở mọi workflow khác.
- Codemagic: Flutter `stable` lên `3.44.7`. Sửa lại: ngày 08/12 comment trong `ci.yml` ghi Flutter "cùng bản với codemagic.yaml" là sai, lúc đó Codemagic dùng `stable` không ghim.

## Kết quả kiểm trên máy

- Policy check 9 workflow: 0 lỗi.
- Manifest với SBOM backend thật (`npm sbom --omit=dev`, 80 component): build 0 lỗi, verify 0 lỗi.
- Sửa SBOM mobile sau khi build: verify báo 1 lỗi, exit 1.
- SBOM chứa URL có mật khẩu: build báo 1 lỗi, exit 1.
- Mobile: 152 gói pub hosted, truy vấn OSV, 0 advisory.

## Ký app và khóa

| Nền tảng | Hiện trạng | Rủi ro | Việc cần làm |
|---|---|---|---|
| Android | Bản release ký bằng debug key (`build.gradle.kts`) | Không phát hành được lên Play Store; ai có debug key chuẩn cũng ký được bản giống | Tạo upload key riêng, lưu trong environment `ops-manual` hoặc Codemagic, không commit; quyết định của chủ sản phẩm |
| iOS | Codemagic `ios_signing` ad hoc, certificate và profile nằm trong Codemagic | Không thấy trong repo, đúng | Giữ trong Codemagic; Claude không có quyền đọc Codemagic để kiểm chủ sở hữu và hạn |
| Repo | Không có keystore, `.p12`, `.mobileprovision` trong git | Gitleaks quét cả lịch sử: pass | Giữ job `Secret scan` bắt buộc |

## Hạn xử lý advisory (đề xuất, chờ chủ repo duyệt)

| Mức | Gói production | Gói dev |
|---|---|---|
| Critical | 2 ngày | 7 ngày, hoặc ghi ngoại lệ có lý do |
| High | 7 ngày | 30 ngày |
| Moderate | 30 ngày | 90 ngày |
| Low | 90 ngày | lần cập nhật kế tiếp |

Ngoại lệ phải có người chịu trách nhiệm, lý do, ngày hết hạn tối đa 90 ngày. CI đang chặn high trở lên ở gói production (`npm audit --omit=dev --audit-level=high`).

## Sổ advisory ngày 09/12/2026

Production: 0 (npm audit `--omit=dev`); mobile: 0 (OSV). Gói dev backend: 31 (1 critical, 30 moderate).

| Gói | Mức | Advisory | Áp dụng cho PawMate? | Cách xử lý | Hạn |
|---|---|---|---|---|---|
| `cross-spawn` 7.0.x | critical | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f | Lỗi chỉ trên Windows; Render và CI chạy Linux, nhưng máy dev Windows chạy jest/eslint | Dependabot PR 5 (lên 7.1.2) | 16/12/2026 |
| `glob`, `minimatch` (qua jest, ts-jest) | moderate | GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Chỉ khi chạy test/lint với pattern do mình viết | Dependabot không vá được (`security_update_not_possible`); cần nâng jest/ts-jest | 09/03/2027 |
| `qs` 6.16.0 (qua supertest) | moderate | GHSA-6pq8-jhm2-2vcw | Chỉ trong test | Dependabot PR 6 (lên 6.17.1) | 09/03/2027 |
| `@typescript-eslint/*` | moderate | theo chuỗi phụ thuộc | Chỉ khi lint | Lên 8.75.0, trong Dependabot PR 14 | 09/03/2027 |
| `eslint` 8, `eslint-config-airbnb-base` | moderate | theo chuỗi phụ thuộc | Chỉ khi lint | Cần nâng major eslint 10; việc riêng | 09/03/2027 |
| Các gói jest còn lại | moderate | theo chuỗi `glob`/`minimatch` | Chỉ khi test | Đi cùng nâng jest | 09/03/2027 |

Ghi chú: báo cáo T02 ngày 08/12 ghi gói dev "không vào image production". Đúng cho Render runtime ở mức code được nạp, nhưng Render cài cả gói dev (`--include=dev`) và `backend/Dockerfile` cũng cài gói dev vào image.

## Dependabot PR không nên merge

- PR 22: `@supabase/supabase-js` lên 2.120.0 cần Node 22; backend chạy Node 20.
- PR 9: image `node` 20 lên 26; thay runtime, cần làm cùng việc nâng Node có kiểm thử riêng.
- PR 16, 18, 20: `@prisma/client` 7, `ioredis` 6, `dotenv` 18 là bản major; cần đọc changelog và test trước.

## Chưa kiểm

- syft, docker build, attestation chạy lần đầu trên runner trong PR 25; attestation chỉ chạy sau merge.
- `xcode: latest` trong Codemagic chưa ghim.
- Chưa có SBOM cho artifact APK/IPA đã build (đang lấy từ lockfile mobile).

## Sự cố sau khi bật bắt buộc ghim SHA (T03)

- Sau khi bật `sha_pinning_required`, job Mobile trên `main` (6a25e76) đỏ ở bước Set up job: `subosito/flutter-action` là composite action, bên trong gọi `actions/cache@v5` theo tag, GitHub từ chối.
- Policy check của T03 không bắt được vì chỉ đọc `uses:` trong workflow của repo, không đọc action lồng bên trong.
- Sửa trong PR 25: bỏ `flutter-action`, cài Flutter 3.44.7 bằng `scripts/ci/install_flutter.sh`, tải từ Google và kiểm sha256 theo `releases_linux.json`. Áp cho `ci.yml` và `android-debug-apk.yml`.
- Các action pinned khác: `attest-build-provenance` gọi `actions/attest` đã ghim SHA; `gitleaks`, `sbom-action`, `setup-python` là action Node; `flyctl-actions` là action Docker. Không bị ảnh hưởng.
- Trong thời gian `main` đỏ, PR mới không merge được vì Mobile là check bắt buộc. Job theo lịch (`data-retention`) không dùng Flutter nên không bị ảnh hưởng.
