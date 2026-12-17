# PawMate Day 4 Figma v0.27 Proof

Ngày: 2026-07-09

## Mục tiêu

Gỡ blocker trước khi chỉnh bottom navigation và bắt đầu v0.27 Home implementation slice: phải có bằng chứng Figma/native-editable cụ thể thay vì dựa vào selection MCP đang trỏ sai node.

## Figma source verified

Figma MCP metadata:

- File: `Pawmate Desgin`
- Current page: `PawMate Stitch Intake` (`2:2`)
- Current selection vẫn là OTP text node `382:87269`, không phải bottom nav.

Vì selection hiện tại không đủ làm source cho bottom nav, dùng node ID từ v0.27 native editable status:

- Section: `PawMate Native Editable Rebuild v0.27 - Full Flow + States - TRUE EDITABLE`
- Section ID: `382:87177`
- P1-07 Home Screen native frame: `382:87373`
- P2-01 Rescue Home native frame: `382:88033`

## Screenshot proof exported from Figma MCP

Export trực tiếp bằng `mcp__figma_mcp_go.save_screenshots`:

- `D:\My Playground\PawMate\docs\design\artifacts\day4_figma_proof\p1-07-v027-home-screen-382-87373.png`
  - Node: `382:87373`
  - Node name: `NativeEditable/P1-07 P1-07 Home Screen`
  - Export result: success
  - Logical size: `390x844`
  - Pixel size on disk: `780x1688`

- `D:\My Playground\PawMate\docs\design\artifacts\day4_figma_proof\p2-01-v027-rescue-home-382-88033.png`
  - Node: `382:88033`
  - Node name: `NativeEditable/P2-01 P2-01 Rescue Home`
  - Export result: success
  - Logical size: `390x844`
  - Pixel size on disk: `780x1688`

Derived crop:

- `D:\My Playground\PawMate\docs\design\artifacts\day4_figma_proof\p1-07-v027-bottom-nav-full-crop-382-87373.png`

## Bottom nav source asset

Local v0.27 QA artifact with all active states:

- `D:\My Playground\PawMate\docs\design\artifacts\native_editable_v027_full\qa-bottom-nav-image-assets-v5-37474644-clean-full-nav.png`

Observed required style from proof:

- Labels remain exactly: `Home / Vet / Health / Rescue / Profile`.
- Active item is a solid terracotta block.
- Active icon and label are white.
- Inactive icons are terracotta line-art.
- Inactive labels are dark brown/neutral.
- Icons follow the pet-care line-art set:
  - Home: house
  - Vet: medical bag
  - Health: heart/ECG
  - Rescue: shield/dog profile
  - Profile: user outline

## Implementation guard

- This proof resolves the blocker for bottom-nav visual reference.
- It does not mean the current Flutter bottom nav already matches v0.27.
- Next implementation must update Flutter `PawMateBottomNav` against these proof images and keep existing route contract:
  - Home -> `/pets`
  - Vet -> `/vets/list`
  - Health -> `/health`
  - Rescue -> `/rescue`
  - Profile -> `/profile`

## Remaining product gaps

- `P1-IM-011` still needs v0.27 Home card/CTA route proof for `Tìm bác sĩ` and clinic card, beyond the current AppBar Vet shortcut.
- `P1-IM-017` still needs Home health reminder card implementation and route proof.
