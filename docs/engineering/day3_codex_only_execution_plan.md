# PawMate Day 3 Codex-Only Execution Plan

Ngày: 2026-07-08

## Mục tiêu

Từ thời điểm này, Codex là người thực thi chính cho PawMate. Không dùng dev phụ trong Day 3. Day 3 tập trung khóa contract trước khi sửa UI mới:

- route ownership
- API/data gap
- app shell/bottom nav/token guard
- P0/P1 regression matrix từ `Impact_Matrix`
- phạm vi Phase 1 reuse và Phase 2 blocker

## Source of truth

| Nguồn | Vai trò |
|---|---|
| `docs/product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx` | SRS Phase 1 chính |
| `docs/product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx` | SRS Phase 2 chính |
| `docs/engineering/day3_route_api_test_contract.md` | Route/API/test contract sinh từ SRS |
| `docs/engineering/day3_regression_test_matrix.md` | P0/P1 regression matrix |
| `docs/engineering/day3_app_shell_token_contract.md` | Contract app shell, token, bottom nav |
| Figma v0.27 | Visual source of truth, cần node proof trước khi đổi UI |

## Quyết định Day 3

1. Giữ `/pets` là route Home hiện tại cho `P1-07 Home Screen`.
2. Không thêm `/home` trong Day 3. Nếu sau này đổi, phải có migration ticket riêng: route mới, redirect `/pets -> /home`, update nav, deep link và tests.
3. Không triển khai Phase 2 backend/UI sâu trước khi khóa schema cho Rescue, Adoption, Chat, Privacy và Preference.
4. `ProfileScreen` và `RescueHomeScreen` untracked hiện tại chỉ là spike/proof; không coi là final v0.27.
5. Figma MCP đã kết nối, nhưng selection hiện tại là text OTP, chưa đủ proof cho bottom nav v0.27. Cần chọn đúng node bottom nav hoặc dùng Figma Go trước khi sửa nav/icon.

## Codex execution flow

1. Contract gate:
   - Đọc `day3_route_api_test_contract.md`.
   - Đọc `day3_regression_test_matrix.md`.
   - Chỉ triển khai code khi impact ID liên quan đã có route/API/test expectation.

2. Test-first guard:
   - Với P0 Phase 1: viết/cập nhật widget/provider/integration test trước khi rebuild UI.
   - Với P0 Phase 2: viết contract test hoặc test scaffold trước; chưa giả lập backend là đã xong.

3. Implementation order:
   - App shell/token/bottom nav.
   - Phase 1 Home/Pet/Auth/Vet/Health/Profile theo SRS.
   - State coverage chung: loading, empty, error, offline.
   - Phase 2 Rescue/Adoption chỉ sau khi backend contract được khóa.

4. Review loop:
   - Sau mỗi cụm thay đổi, chạy test liên quan.
   - Chạy `flutter test` trước khi chốt mobile baseline.
   - Nếu backend bị đụng tới, chạy `npm test -- --silent`, `npm run build`, `npm run lint -- --quiet`.
   - Chạy `git diff --check` trên file touched.

## Không được làm

- Không tạo `P2-00 Home Dashboard`.
- Không đổi nav khỏi `Home / Vet / Health / Rescue / Profile` nếu chưa có yêu cầu mới trong SRS/Figma.
- Không claim Figma visual match khi chưa có screenshot/node proof.
- Không dùng image-only workaround cho UI nếu mục tiêu là Dev Mode/native widget thật.
- Không coi Phase 2 Rescue/Adoption là done khi backend schema/API còn thiếu.

## Day 3 Definition of Done

- `day3_route_api_test_contract.md` không lỗi encoding và phản ánh route hiện tại.
- `day3_regression_test_matrix.md` có đủ P0/P1 impact cases.
- Không còn artifact Day 3 nào giả định có executor phụ.
- Verification command pass hoặc blocker được ghi rõ.
- Knowledge log mới ghi trạng thái Codex-only và next best step.
