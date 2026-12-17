# PawMate Dirty Worktree Audit v1

## 1. Baseline

- Thời điểm snapshot: Day 6, 13-07-2026.
- HEAD: `4910aa0e9b811b05361650c8d3ea193ca70a0b7d` trên branch `main`.
- Tổng entry theo `git status --porcelain=v1 --untracked-files=all`: **33.892**.
- Tracked modified: **85**.
- Untracked: **33.807**.
- Staged: **0**.
- Entry chưa phân loại: **0**.

Con số 33.892 không phải 33.892 file product source. Phần lớn là workspace tạm từ SRS/design extraction. Không xóa tự động vì chưa có phê duyệt retention.

## 2. Phân loại đầy đủ

| Category | Số entry | Owner/provenance | Quyết định Day 6 |
|---|---:|---|---|
| `GENERATED_SRS_DESIGN_WORKSPACE` | 31.450 | Document/design tool hoặc prior run | Giữ làm reference; không promote vào product source |
| `GENERATED_TEMP_EVIDENCE` | 1.226 | Local tool/prior run | Giữ tạm; loại khỏi source review |
| `DESIGN_REFERENCE_ARTIFACT` | 854 | Design/user | Bảo toàn; audit trước khi promote |
| `PROJECT_KNOWLEDGE_LOG` | 116 | User/Codex | Bảo toàn continuity; review trước khi track |
| `TRACKED_MODIFIED_SOURCE` | 85 | User hoặc prior Codex, chưa thể quy attribution tự động | Review diff/test trước integration |
| `GENERATED_BACKEND_EVIDENCE` | 74 | Test tool | Giữ proof; không coi là source |
| `PRODUCT_SOURCE_SRS` | 44 | PO/BA/user | Critical; bảo toàn và source-lock |
| `MOBILE_IMPLEMENTATION_CANDIDATE` | 20 | User hoặc prior Codex, chưa xác minh | Review code/test/visual trước integration |
| `ENGINEERING_QA_DOCUMENT` | 18 | Codex + user review | Review rồi mới track |
| `BACKEND_IMPLEMENTATION_CANDIDATE` | 2 | User hoặc prior Codex, chưa xác minh | Review và test trước integration |
| `GENERATED_MOBILE_BUILD` | 1 | Build tool | Không coi là product source |
| `LOCAL_TOOL_STATE` | 1 | Local tool | Giữ local, không promote |
| `PROJECT_RULE` | 1 | Codex với user approval | Bảo toàn và track khi duyệt commit |

Risk distribution: 44 `CRITICAL`, 962 `HIGH`, 31.584 `MEDIUM`, 1.302 `LOW`. Risk biểu thị mức cần bảo toàn/review, không phải số defect.

## 3. Vùng thay đổi quan trọng

- 85 tracked modified gồm 30 file `mobile`, 26 file `backend` và các file generated platform/plugin cùng design system.
- `git diff --numstat` có 57 file text; các màn Pet List, Vet Map, Notification Center, Health Timeline và Reminder Calendar có churn lớn nhất.
- Untracked implementation cần review riêng:
  - Backend: `backend/tests/phase2.contract.test.ts`, `backend/scripts/supabase-keepalive.cjs`.
  - Mobile source: `add_health_event_screen.dart`, `profile_screen.dart`, `rescue_home_screen.dart`.
  - Mobile tests: OTP, Register, Notification, Pet navigation, Profile, Rescue và visual Auth proof.
  - Mobile assets: navigation icons và Auth images.
- Git phát cảnh báo LF sẽ đổi sang CRLF trên nhiều tracked file. Day 6 không normalize line endings để tránh churn ngoài scope.

## 4. Generated workspace lớn

| Prefix | Số entry xấp xỉ | Nhận định |
|---|---:|---|
| `temp/srs_image_update_20260703` | 15.569 | SRS image-update workspace |
| `temp/day5_srs_extract` | 15.543 | SRS extraction workspace |
| `temp/qa` | 1.068 | QA evidence |
| `docs/design` | 854 | Design artifacts/reference |
| `temp/design` | 291 | Design generation workspace |

Root `.gitignore` chưa loại `temp/`, `backend/coverage/`, `backend/temp/` và project Knowledge Log. Việc thay ignore/retention là quyết định riêng, không thực hiện trong Day 6 vì có thể che mất evidence người dùng cần giữ.

## 5. Quy tắc integration

1. Không revert hoặc xóa file chỉ vì untracked/modified.
2. Trước khi dùng implementation candidate, đọc diff/source chính xác, chạy focused test rồi nearest broader gate.
3. Generated evidence không được import vào runtime source.
4. Product SRS/design/reference phải được giữ nguyên; mọi derivative phải có trace về source.
5. Cleanup chỉ được làm sau khi có retention manifest và user approval.

## 6. Evidence

- [Raw git status](../../temp/proof/day6_20260713/git_status_porcelain.txt).
- [Full 33.892-row classification manifest](../../temp/proof/day6_20260713/dirty_worktree_manifest.csv), SHA-256 `F950E41FA36BE73AE8829AE22225D5A3CB332C4CD5F3A6539ACDF5DBC7B05154`.
- [Classification summary](../../temp/proof/day6_20260713/dirty_worktree_summary.json).
- [Tracked files](../../temp/proof/day6_20260713/git_tracked_files.txt).
- [Diff numstat](../../temp/proof/day6_20260713/git_diff_numstat.txt).
- [Diff name/status](../../temp/proof/day6_20260713/git_diff_name_status.txt).

## 7. Kết luận

100% entry trong snapshot có category, owner/provenance class, risk và action. Không có entry `UNCLEAR_REVIEW_REQUIRED`; không có thao tác xóa/revert/stage/commit trong audit.
