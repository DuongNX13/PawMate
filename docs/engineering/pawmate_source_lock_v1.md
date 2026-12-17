# PawMate Source Lock v1

## 1. Phạm vi

Artifact này khóa nguồn dùng cho roadmap Day 1-78 tại thời điểm Day 6. Việc khóa nguồn không đồng nghĩa mọi nội dung đã được phê duyệt hoặc implementation đã hoàn thành.

- Thời điểm kiểm tra: 13-07-2026, múi giờ Asia/Bangkok.
- Git root: `D:/My Playground/PawMate`.
- Branch: `main`.
- HEAD: `4910aa0e9b811b05361650c8d3ea193ca70a0b7d`.
- Remote: `https://github.com/DuongNX13/PawMate.git`.

## 2. Nguồn sản phẩm và thiết kế

| Nguồn | Vai trò | SHA-256 hoặc định danh | Trạng thái |
|---|---|---|---|
| [SRS Phase 1 v1.0](../product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx) | Product behavior source of truth | `51F155D33E557999FB623B359E4F8247CE1B4393BDA1B3BB6CBC58D715258555` | `LOCKED` |
| [SRS Phase 2 v1.0](../product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx) | Product behavior source of truth | `851C1B14F2899DBC8D0D9D33527F0B806F8EA29B9898344773B9031303DEEF3B` | `LOCKED` |
| [Day 1 Design System](../design/day1_design_system.md) | Token/rule reference | `CB4773FCACFB61DCD5F5AC036B32705451FE3A86C694FF923CA14A0F6B3AC1F2` | `LOCKED_WITH_DIFF_REVIEW_REQUIRED` |
| [Figma v0.27](https://www.figma.com/design/zPyYIN058igxtbj44G30o8/Pawmate-Desgin?node-id=382-87269) | Visual source of truth | File `zPyYIN058igxtbj44G30o8`, node `382:87269`, expected section `PawMate Native Editable Rebuild v0.27 - Full Flow + States - TRUE EDITABLE` | `LIVE_VERIFICATION_BLOCKED` |

Figma MCP trả về `plugin not connected` khi gọi metadata và node `382:87269`. Vì vậy Day 6 chỉ khóa pointer đã được người dùng cung cấp; không tuyên bố đã đọc live design tree. Trước Day 9 phải reconnect plugin và xác minh tên section, node, số màn và version trực tiếp.

## 3. Nguồn quản trị triển khai

| Artifact | SHA-256 tại Day 6 |
|---|---|
| [Master Plan](../management/pawmate_v1_master_plan_v1_1_2026-07-13.md) | `4A79FDB54F7085C120191EF7589AA1279D5D758EDD0D8B201D9EA542A2EF5051` |
| [Roadmap Day 1-78](../management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md) | `D4E06403849C155B831F5AD94F987AF96AD56340CA77B8EFFD9846421B6D0D59` |
| [Execution Ledger](../management/pawmate_execution_ledger_v1_1_2026-07-13.md) | `E87C48958BC45862BD0B7DE84ACAB5DD92A2E3DC7CF65DCCA5BDB1EC5CFE17A5` |

Các hash quản trị trên là snapshot sau khi Day 6 được đánh dấu `IN PROGRESS` và trước khi chốt artifact Day 6. Sau mỗi thay đổi kế hoạch phải tạo hash mới trong evidence, không ghi đè hash lịch sử.

## 4. Toolchain quan sát được

- PowerShell `5.1.26100.8655`.
- Node.js `v24.14.0`.
- npm `11.9.0`.
- Java `17.0.19`.
- Flutter `3.41.6 stable`, chạy qua junction `D:\mp`.

## 5. Quy tắc sử dụng nguồn

1. SRS quyết định behavior, field, permission, impact và state.
2. Figma v0.27 quyết định visual khi live node đã được xác minh.
3. Repo/test chạy thật quyết định trạng thái implementation; tài liệu không được dùng để giả định code đã tồn tại.
4. Không xóa, revert, stage hoặc commit dirty worktree trong Day 6.
5. Mọi thay đổi nguồn sau snapshot phải ghi path, hash mới, lý do và impact vào execution ledger.

## 6. Evidence

- [Source lock manifest](../../temp/proof/day6_20260713/source_lock_manifest.json).
- [Git root](../../temp/proof/day6_20260713/git_root.txt).
- [Git HEAD](../../temp/proof/day6_20260713/git_head.txt).
- [Git branch](../../temp/proof/day6_20260713/git_branch.txt).
- [Toolchain versions](../../temp/proof/day6_20260713/toolchain_versions.txt).
- [Figma MCP status](../../temp/proof/day6_20260713/figma_mcp_status.txt), SHA-256 `DD01A42FC91161170B09AF6FF51DAE23A68FC7D50ACD2CC014F67D22A987ED4B`.

## 7. Kết luận

- SRS, Git baseline và management artifacts: khóa được bằng hash/commit.
- Figma live metadata: chưa xác minh do plugin chưa kết nối; đây là blocker cho Day 9, không phải lý do xóa hoặc thay nguồn ở Day 6.
- Source lock Day 6 đủ để tiếp tục audit và Day 7 contract, với điều kiện không tuyên bố visual fidelity trước khi Figma reconnect.
